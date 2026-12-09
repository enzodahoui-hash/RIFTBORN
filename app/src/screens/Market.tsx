import { useMemo, useState } from 'preact/hooks';
import { Btn, Modal, PageHead } from '@/ui/common';
import { Icon } from '@/art/icons';
import { toast } from '@/ui/toast';
import { audio } from '@/audio/engine';
import { bestOrderFor, referencePrice, bucketOf, feeOf, minNextBid, leading, matchesCriteria } from '@/economy/market.ts';
import { api } from '@/net/api';
import { COMP_RARITIES, type CompRarity, type ItemRef, type Listing, type Unit, type EconState, type OrderCriteria, type Trade } from '@/economy/types.ts';
import { characterScarcity } from '@/economy/scarcity.ts';
import { ctx, ME, exec, newOpKey, myBalance, playerName, econ as econState, refresh } from '@/econ-client/host';
import { useEcon } from '@/econ-client/useEcon';
import { UnitCard, IvBadge, Locks } from '@/econ-client/ui';
import { summarizeUnit, RARITY_PT, charOfEcon, finishName, cosmeticLabel, fmt, skinName, originName } from '@/econ-client/view';
import { RASTER_ART } from '@/art/rasterArt';
import { pendingArt } from '@/art/CharacterArt';
import { RARITIES } from '@/config/universe';
import { originEmblem } from '@/config/assetCatalog';

type Tab = 'comprar' | 'leiloes' | 'ordens' | 'vender' | 'trocas' | 'historico';
const TABS: [Tab, string][] = [['comprar', 'Comprar'], ['leiloes', 'Leilões'], ['ordens', 'Ordens de compra'], ['vender', 'Vender'], ['trocas', 'Trocas'], ['historico', 'Histórico e preços']];
const released = () => ctx.cat.characters.filter((c) => c.status === 'lancado');
const itemName = (s: EconState, r: ItemRef) => r.type === 'unit' ? `${charOfEcon(s.units[r.id]?.characterId ?? '')?.name ?? '?'} #${s.units[r.id]?.serial}` : cosmeticLabel(s.cosmetics[r.id]);
const rarityOf = (u: Unit) => charOfEcon(u.characterId).rarity;
const H = 3600_000;
const until = (t: number) => { const m = Math.max(0, Math.round((t - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`; };

export default function Market({ params }: { params: string[] }) {
  const s = useEcon();
  const [tab, setTab] = useState<Tab>((params[0] as Tab) || 'comprar');
  const credits = myBalance('credits');
  const reserved = Object.values(s.holds).filter((h) => h.player === ME && h.asset === 'credits').reduce((a, h) => a + h.amount, 0);
  return (
    <div class="screen market">
      <PageHead eyebrow="Praça de Cinzaluz" title="Mercado" em="dos jogadores" sub="Preços definidos pelos jogadores. Preço de referência é informativo, nunca imposto." accent="#f1c768">
        <span class="currency"><Icon name="coin" size={18} /><b class="num">{fmt(credits)}</b> livres</span><span class="currency currency--minor" title="Créditos reservados em lances e ordens"><Icon name="lock" size={16} />{fmt(reserved)} reservados</span>
      </PageHead>
      <p class="small muted">Mercado do servidor local (Alpha): os outros vendedores e compradores são contas reais deste servidor. Reserva, taxa de 5%, travas e liquidação atômica acontecem no servidor. Leilões de até 24 h; lances nos últimos 2 min prorrogam o fim.</p>
      <div class="tabs" role="tablist" style="margin:12px 0 16px">{TABS.map(([k, l]) => <button key={k} role="tab" class="tab" aria-selected={tab === k} onClick={() => { audio.sfx('nav'); setTab(k); }}>{l}</button>)}</div>
      {tab === 'comprar' && <BuyTab />}
      {tab === 'leiloes' && <AuctionTab />}
      {tab === 'ordens' && <OrdersTab />}
      {tab === 'vender' && <SellTab preselect={params[0] === 'vender' ? params[1] : undefined} />}
      {tab === 'trocas' && <TradeTab />}
      {tab === 'historico' && <HistoryTab />}
    </div>
  );
}

/* ---------------------------------------------------------------- buy now */
interface F { ch: string; rar: CompRarity | ''; minIv: number; minF: number; minI: number; minT: number; finish: string; edition: string; maxPrice: number; kind: 'unit' | 'cosmetic' }
const F0: F = { ch: '', rar: '', minIv: 0, minF: 0, minI: 0, minT: 0, finish: '', edition: '', maxPrice: 0, kind: 'unit' };
function Filters({ f, set }: { f: F; set: (f: F) => void }) {
  const num = (k: keyof F, label: string, max: number) => <label class="field field--sm"><span class="label">{label}</span><input class="input" type="number" min={0} max={max} value={f[k] as number} onInput={(e) => set({ ...f, [k]: Number((e.target as HTMLInputElement).value) || 0 })} /></label>;
  return (
    <details class="filters panel panel--flat" open>
      <summary>Filtros avançados</summary>
      <div class="filterbar">
        <select class="select" value={f.kind} onChange={(e) => set({ ...f, kind: (e.target as HTMLSelectElement).value as F['kind'] })} aria-label="Tipo"><option value="unit">Personagens</option><option value="cosmetic">Cosméticos</option></select>
        {f.kind === 'unit' && <>
          <select class="select" value={f.ch} onChange={(e) => set({ ...f, ch: (e.target as HTMLSelectElement).value })} aria-label="Personagem"><option value="">Todos os personagens</option>{released().map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select class="select" value={f.rar} onChange={(e) => set({ ...f, rar: (e.target as HTMLSelectElement).value as CompRarity })} aria-label="Raridade"><option value="">Todas as raridades</option>{COMP_RARITIES.map((r) => <option key={r} value={r}>{RARITY_PT[r]}</option>)}</select>
          {num('minIv', 'IV % mín.', 100)}{num('minF', 'Força mín.', 15)}{num('minI', 'Impacto mín.', 15)}{num('minT', 'Técnica mín.', 15)}
          <select class="select" value={f.finish} onChange={(e) => set({ ...f, finish: (e.target as HTMLSelectElement).value })} aria-label="Acabamento"><option value="">Qualquer acabamento</option>{ctx.cat.finishes.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <select class="select" value={f.edition} onChange={(e) => set({ ...f, edition: (e.target as HTMLSelectElement).value })} aria-label="Edição"><option value="">Qualquer edição</option>{ctx.cat.editions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        </>}
        {num('maxPrice', 'Preço máx. (0 = sem limite)', 1e9)}
        <Btn size="sm" variant="ghost" onClick={() => set(F0)}>Limpar</Btn>
      </div>
    </details>
  );
}
const passes = (s: EconState, r: ItemRef, price: number, f: F) => {
  if (r.type !== f.kind) return false;
  if (f.maxPrice && price > f.maxPrice) return false;
  if (r.type === 'cosmetic') return true;
  const u = s.units[r.id]; if (!u) return false;
  const c: OrderCriteria = { characterId: f.ch || undefined, rarity: f.rar || undefined, minIvPct: f.minIv || undefined, minForca: f.minF || undefined, minImpacto: f.minI || undefined, minTecnica: f.minT || undefined, finishId: f.finish || undefined, editionId: f.edition || undefined };
  return matchesCriteria(ctx, u, c);
};

function UnitCells({ u }: { u: Unit }) {
  const m = summarizeUnit(u); const s = useEcon(); const sc = characterScarcity(s, u.characterId);
  return <>
    <td><div class="row"><span class="mini"><UnitCard unit={u} /></span><div><b>{m.name}</b><br /><span class="small muted">#{m.serial}</span></div></div></td>
    <td><span class={`rbadge r-${m.rarity}`}>{RARITY_PT[m.rarity]}</span></td><td><IvBadge pct={m.ivPct} perfect={m.perfect} zero={m.zero} /></td>
    <td class="num">{u.iv.forca}/{u.iv.impacto}/{u.iv.tecnica}</td><td class="num">{m.level} · {m.mastery}</td><td>{m.edition ?? '—'}</td><td>{m.finish}</td>
    <td class="num small" title="Unidades deste personagem visíveis para você (suas e anunciadas)">{sc.existing} exist.</td>
  </>;
}

/* ------------------------------------------------- showcase (character-first market)
 * Default "Comprar" view: every launched character as a tile with its lowest price and number of offers; clicking one
 * opens that character's offers, cheapest first. Mechanics inspired by classic CCG markets; layout and art are ours. */
type ShowSort = 'preco' | 'ofertas' | 'raridade' | 'nome';
const RANK: Record<CompRarity, number> = { comum: 1, incomum: 2, raro: 3, epico: 4, lendario: 5, mitico: 6 };
function BuyTab() {
  const [mode, setMode] = useState<'vitrine' | 'lista'>('vitrine');
  return (<>
    <div class="tabs mk-mode" role="tablist" aria-label="Modo de busca">
      <button role="tab" class="tab" aria-selected={mode === 'vitrine'} onClick={() => setMode('vitrine')}>Vitrine por personagem</button>
      <button role="tab" class="tab" aria-selected={mode === 'lista'} onClick={() => setMode('lista')}>Busca avançada (IV, atributos)</button>
    </div>
    {mode === 'vitrine' ? <Showcase /> : <ListBuy />}
  </>);
}
function Showcase() {
  const s = useEcon();
  const [q, setQ] = useState(''); const [origin, setOrigin] = useState(''); const [rar, setRar] = useState<CompRarity | ''>('');
  const [only, setOnly] = useState(false); const [sort, setSort] = useState<ShowSort>('preco');
  const [open, setOpen] = useState<string | null>(null);
  const stats = useMemo(() => {
    const m: Record<string, { n: number; min: number; mine: number }> = {};
    for (const l of Object.values(s.listings)) {
      if (l.status !== 'open' || l.seller === ME || l.item.type !== 'unit') continue;
      const u = s.units[l.item.id]; if (!u) continue;
      const e = (m[u.characterId] ??= { n: 0, min: Infinity, mine: 0 }); e.n++; e.min = Math.min(e.min, l.price);
    }
    for (const u of Object.values(s.units)) if (u.owner === ME && !u.destroyed) (m[u.characterId] ??= { n: 0, min: Infinity, mine: 0 }).mine++;
    return m;
  }, [s.listings, s.units]);
  const origins = useMemo(() => [...new Set(released().map((c) => c.origin))], []);
  const chars = released().filter((c) => (!q || c.name.toLowerCase().includes(q.toLowerCase())) && (!origin || c.origin === origin) && (!rar || c.rarity === rar) && (!only || (stats[c.id]?.n ?? 0) > 0))
    .sort((a, b) => {
      const A = stats[a.id], B = stats[b.id];
      if (sort === 'nome') return a.name.localeCompare(b.name);
      if (sort === 'raridade') return RANK[b.rarity] - RANK[a.rarity] || a.name.localeCompare(b.name);
      if (sort === 'ofertas') return (B?.n ?? 0) - (A?.n ?? 0) || a.name.localeCompare(b.name);
      return (A?.min ?? Infinity) - (B?.min ?? Infinity) || RANK[b.rarity] - RANK[a.rarity];
    });
  const total = Object.values(stats).reduce((a, x) => a + x.n, 0);
  return (<>
    <div class="mk-bar">
      <input class="input mk-search" type="search" placeholder="Buscar personagem…" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} aria-label="Buscar personagem" />
      <div class="mk-chips" role="group" aria-label="Origem">
        <button class={`mk-chip ${origin === '' ? 'is-on' : ''}`} aria-pressed={origin === ''} onClick={() => setOrigin('')}>Todas</button>
        {origins.map((o) => { const em = originEmblem(o); return <button key={o} class={`mk-chip ${origin === o ? 'is-on' : ''}`} aria-pressed={origin === o} onClick={() => setOrigin(origin === o ? '' : o)}>{em && <img src={em.src} alt="" />}{originName(o)}</button>; })}
      </div>
      <select class="select" value={rar} onChange={(e) => setRar((e.target as HTMLSelectElement).value as CompRarity | '')} aria-label="Raridade"><option value="">Todas as raridades</option>{COMP_RARITIES.map((r) => <option key={r} value={r}>{RARITY_PT[r]}</option>)}</select>
      <select class="select" value={sort} onChange={(e) => setSort((e.target as HTMLSelectElement).value as ShowSort)} aria-label="Ordenar"><option value="preco">Menor preço</option><option value="ofertas">Mais ofertas</option><option value="raridade">Raridade</option><option value="nome">Nome</option></select>
      <label class="mk-only"><input type="checkbox" checked={only} onChange={(e) => setOnly((e.target as HTMLInputElement).checked)} /> Só com ofertas</label>
    </div>
    <p class="small muted">{chars.length} personagens · {total} oferta(s) à venda agora</p>
    <div class="mk-grid">
      {chars.map((c) => {
        const st = stats[c.id]; const r = RARITIES[c.rarity]; const art = RASTER_ART[c.id]?.full; const pend = !art ? pendingArt(c.origin) : null;
        return (
          <button key={c.id} type="button" class={`mk-tile ctile r-${c.rarity} ${st?.n ? '' : 'is-empty'}`} style={`--rar:${r.main};--rar-l:${r.light}`} onClick={() => { audio.sfx('nav'); setOpen(c.id); }}
            aria-label={`${c.name}, ${RARITY_PT[c.rarity]}, ${st?.n ? `${st.n} ofertas a partir de ${st.min} créditos` : 'sem ofertas'}`}>
            <span class="ctile__art">{art ? <img src={art.src} srcSet={art.srcSet} sizes="180px" alt="" loading="lazy" decoding="async" style={`object-position:${art.focal ?? '50% 20%'}`} /> : pend && <img src={pend.bg} alt="" loading="lazy" />}</span>
            <span class="ctile__gem" aria-hidden="true" />
            <span class="ctile__name">{c.name}</span>
            <span class="mk-price">{st?.n ? <><small>a partir de</small><b class="num"><Icon name="coin" size={13} />{fmt(st.min)}</b></> : <small>sem ofertas</small>}</span>
            {st?.n ? <span class="mk-count" title="Ofertas à venda">{st.n}</span> : null}
            {st?.mine ? <span class="mk-mine" title="Unidades suas deste personagem">você tem {st.mine}</span> : null}
          </button>
        );
      })}
    </div>
    {open && <CharacterMarket id={open} onClose={() => setOpen(null)} />}
  </>);
}
function CharacterMarket({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useEcon(); const c = charOfEcon(id); const art = RASTER_ART[id]?.full;
  const [sel, setSel] = useState<Listing | null>(null);
  const offers = Object.values(s.listings).filter((l) => l.status === 'open' && l.seller !== ME && l.item.type === 'unit' && s.units[l.item.id]?.characterId === id).sort((a, b) => a.price - b.price);
  const mine = Object.values(s.units).filter((u) => u.owner === ME && !u.destroyed && u.characterId === id);
  const auctions = Object.values(s.auctions).filter((a) => a.status === 'open' && a.item.type === 'unit' && s.units[a.item.id]?.characterId === id).length;
  return (
    <Modal title={`${c.name} no mercado`} onClose={onClose}>
      <div class="mk-char">
        <div class="mk-char__art" style={`--rar:${RARITIES[c.rarity].main}`}>{art ? <img src={art.src} alt="" /> : <span class="muted small">arte oficial pendente</span>}</div>
        <div class="stack">
          <p><span class={`rbadge r-${c.rarity}`}>{RARITY_PT[c.rarity]}</span> <span class="muted">{originName(c.origin)}</span></p>
          <dl class="kv"><dt>Menor preço</dt><dd class="num">{offers.length ? fmt(offers[0].price) : '—'}</dd><dt>Ofertas</dt><dd class="num">{offers.length}</dd><dt>Leilões abertos</dt><dd class="num">{auctions}</dd><dt>Você tem</dt><dd class="num">{mine.length}</dd></dl>
          {offers[0] && <RefBox item={offers[0].item} />}
          {offers.length === 0 ? <p class="empty small">Ninguém está vendendo {c.name} agora. Crie uma ordem de compra para ser avisado quando aparecer.</p> : (
            <div class="tbl-wrap"><table class="tbl tbl--market"><thead><tr><th>IV</th><th>F/I/T</th><th>Nível</th><th>Acabamento</th><th>Edição</th><th class="num">Preço</th><th /></tr></thead>
              <tbody>{offers.map((l, i) => { const u = s.units[l.item.id]; const m = summarizeUnit(u); return (
                <tr key={l.id} data-listing={l.id}><td><IvBadge pct={m.ivPct} perfect={m.perfect} zero={m.zero} /></td><td class="num">{u.iv.forca}/{u.iv.impacto}/{u.iv.tecnica}</td><td class="num">{m.level}</td><td>{m.finish}</td><td>{m.edition ?? '—'}</td>
                  <td class="num"><b>{fmt(l.price)}</b>{i === 0 && <small class="mk-best"> mais barato</small>}</td><td><Btn size="sm" class={i === 0 ? 'btn--cta' : ''} onClick={() => setSel(l)}>Comprar</Btn></td></tr>); })}</tbody></table></div>)}
          <div class="row">
            {mine[0] && <Btn variant="ghost" onClick={() => { onClose(); location.hash = `#/market/vender/${mine[0].id}`; }}>Vender um meu</Btn>}
            <span class="grow" /><Btn variant="ghost" onClick={onClose}>Fechar</Btn>
          </div>
        </div>
      </div>
      {sel && <BuyModal l={sel} onClose={() => setSel(null)} />}
    </Modal>
  );
}

function ListBuy() {
  const s = useEcon();
  const [f, setF] = useState<F>(F0);
  const [sort, setSort] = useState<'preco' | 'iv' | 'recente'>('preco');
  const [sel, setSel] = useState<Listing | null>(null);
  const list = useMemo(() => Object.values(s.listings).filter((l) => l.status === 'open' && l.seller !== ME && passes(s, l.item, l.price, f))
    .sort((a, b) => sort === 'preco' ? a.price - b.price : sort === 'recente' ? b.createdAt - a.createdAt
      : (a.item.type === 'unit' && b.item.type === 'unit' ? (s.units[b.item.id].iv.forca + s.units[b.item.id].iv.impacto + s.units[b.item.id].iv.tecnica) - (s.units[a.item.id].iv.forca + s.units[a.item.id].iv.impacto + s.units[a.item.id].iv.tecnica) : 0)), [s.listings, f, sort]);
  return (<>
    <Filters f={f} set={setF} />
    <div class="row" style="margin:8px 0"><span class="small muted grow">{list.length} anúncio(s)</span><select class="select" style="width:auto" value={sort} onChange={(e) => setSort((e.target as HTMLSelectElement).value as typeof sort)} aria-label="Ordenar"><option value="preco">Menor preço</option><option value="iv">Maior IV</option><option value="recente">Mais recentes</option></select></div>
    {list.length === 0 ? <p class="empty small">Nenhum anúncio com esses filtros.</p> : (
      <div class="tbl-wrap"><table class="tbl tbl--market"><thead>{f.kind === 'unit' ? <tr><th>Personagem</th><th>Raridade</th><th>IV</th><th>F/I/T</th><th>Nível · maestria</th><th>Edição</th><th>Acabamento</th><th>Escassez</th><th class="num">Preço</th><th /></tr> : <tr><th>Item</th><th>Vendedor</th><th class="num">Preço</th><th /></tr>}</thead>
        <tbody>{list.map((l) => <tr key={l.id} data-listing={l.id} data-item={l.item.id}>{l.item.type === 'unit' ? <UnitCells u={s.units[l.item.id]} /> : <><td>{cosmeticLabel(s.cosmetics[l.item.id])}</td><td>{playerName(l.seller)}</td></>}
          <td class="num"><b>{fmt(l.price)}</b></td><td><Btn size="sm" onClick={() => setSel(l)}>Comprar…</Btn></td></tr>)}</tbody></table></div>)}
    {sel && <BuyModal l={sel} onClose={() => setSel(null)} />}
  </>);
}

function RefBox({ item }: { item: ItemRef }) {
  const s = useEcon(); const b = bucketOf(s, ctx, item); const r = referencePrice(s, ctx, b);
  return <div class="refbox small"><b>Preço de referência</b> <span class="muted">(grupo: {b.replace(/\|/g, ' · ')})</span><br />{r.reliable ? <>Mediana <b class="num">{fmt(r.median!)}</b> · média {fmt(r.mean!)} · {r.n} vendas válidas · {r.excluded} excluída(s)</> : <span class="warn">{r.message}</span>}</div>;
}

function BuyModal({ l, onClose }: { l: Listing; onClose: () => void }) {
  const s = useEcon();
  const [key] = useState(() => newOpKey('buy'));
  const credits = myBalance('credits');
  const similar = l.item.type === 'unit' ? Object.values(s.listings).filter((x) => x.id !== l.id && x.status === 'open' && x.item.type === 'unit' && bucketOf(s, ctx, x.item) === bucketOf(s, ctx, l.item)).slice(0, 3) : [];
  const go = async () => { const r = await exec('market.buyNow', { listingId: l.id, expectedPrice: l.price }, key); if (!r.ok) { toast(r.message); return; } audio.sfx('coin'); toast(`Comprado: ${itemName(econState(), l.item)}.`); onClose(); };
  return (
    <Modal title={`Comprar ${itemName(s, l.item)}`} onClose={onClose}>
      <div class="umodal">{l.item.type === 'unit' && <div class="umodal__card"><UnitCard unit={s.units[l.item.id]} variant="inspect" /></div>}
        <div class="stack">
          <dl class="kv"><dt>Vendedor</dt><dd>{playerName(l.seller)}</dd><dt>Preço</dt><dd class="num">{fmt(l.price)}</dd><dt>Taxa (paga pelo vendedor)</dt><dd class="num">{fmt(feeOf(ctx, 'listing', l.price))} ({ctx.cfg.fees.listing * 100}% — experimental)</dd><dt>Seu saldo após</dt><dd class="num">{fmt(credits - l.price)}</dd></dl>
          {l.item.type === 'unit' && <p class="small">Skin equipada pelo vendedor <b>não</b> acompanha a unidade. {s.units[l.item.id].bound ? `Edição vinculada (${skinName(s.units[l.item.id].bound!.skinDefId)}) acompanha.` : ''}</p>}
          <RefBox item={l.item} />
          {similar.length > 0 && <div class="small"><b>Unidades semelhantes à venda</b><ul>{similar.map((x) => <li key={x.id}>{itemName(s, x.item)} · IV {summarizeUnit(s.units[x.item.id]).ivPct}% · {fmt(x.price)}</li>)}</ul></div>}
          <div class="row"><Btn variant="ghost" onClick={onClose}>Cancelar</Btn><span class="grow" /><Btn class="btn--cta" disabled={credits < l.price} onClick={go}>Confirmar compra</Btn></div>
        </div></div>
    </Modal>
  );
}

/* ---------------------------------------------------------------- auctions */
function AuctionTab() {
  const s = useEcon();
  const list = Object.values(s.auctions).filter((a) => a.status === 'open').sort((a, b) => a.endsAt - b.endsAt);
  const done = Object.values(s.auctions).filter((a) => a.status !== 'open' && (a.seller === ME || a.bids.some((b) => b.bidder === ME))).slice(-6).reverse();
  const [bid, setBid] = useState<Record<string, number>>({});
  const [keys, setKeys] = useState<Record<string, string>>({});
  const place = async (id: string, amount: number) => { const k = keys[id] ?? newOpKey('bid'); setKeys({ ...keys, [id]: k }); const r = await exec('market.bid', { auctionId: id, amount }, `${k}:${amount}`); toast(r.ok ? `Lance de ${fmt(amount)} registrado. Créditos reservados.` : r.message); if (r.ok) audio.sfx('coin'); };
  return (<>
    {list.length === 0 ? <p class="empty small">Nenhum leilão aberto.</p> : <div class="auctions">{list.map((a) => { const top = leading(a); const min = minNextBid(ctx, a); const v = bid[a.id] ?? min; return (
      <article key={a.id} class="auction panel panel--glass">
        <div class="auction__item">{a.item.type === 'unit' && <span class="mini"><UnitCard unit={s.units[a.item.id]} /></span>}<div><b>{itemName(s, a.item)}</b><br /><span class="small muted">{playerName(a.seller)} · termina em {until(a.endsAt)}</span>{a.item.type === 'unit' && <><br /><IvBadge {...(({ ivPct: pct, perfect, zero }) => ({ pct, perfect, zero }))(summarizeUnit(s.units[a.item.id]))} /></>}</div></div>
        <dl class="kv small"><dt>Lance inicial</dt><dd class="num">{fmt(a.startPrice)}</dd><dt>Maior lance válido</dt><dd class="num">{top ? `${fmt(top.amount)} · ${top.bidder === ME ? 'você' : playerName(top.bidder)}` : '—'}</dd><dt>Incremento mínimo</dt><dd class="num">{fmt(min - (top?.amount ?? a.startPrice))}</dd></dl>
        <details class="small"><summary>Histórico de lances ({a.bids.length})</summary><ol>{a.bids.slice().reverse().map((b, i) => <li key={i}>{fmt(b.amount)} · {b.bidder === ME ? 'você' : playerName(b.bidder)} · {b.status}</li>)}</ol></details>
        {a.seller === ME ? <Btn size="sm" variant="ghost" disabled={a.bids.length > 0} onClick={async () => { const r = await exec('market.cancelAuction', { auctionId: a.id }, newOpKey('ac')); toast(r.ok ? 'Leilão cancelado.' : r.message); }}>{a.bids.length ? 'Com lances: não cancelável' : 'Cancelar leilão'}</Btn> :
          <div class="row"><input class="input" type="number" min={min} value={v} onInput={(e) => setBid({ ...bid, [a.id]: Number((e.target as HTMLInputElement).value) })} aria-label="Valor do lance" /><Btn size="sm" disabled={v < min || v > myBalance('credits') || top?.bidder === ME} onClick={() => place(a.id, v)}>{top?.bidder === ME ? 'Você lidera' : 'Dar lance'}</Btn></div>}
      </article>); })}</div>}
    {done.length > 0 && <section class="panel panel--glass" style="margin-top:16px"><h2 class="panel__title">Seus leilões encerrados</h2><ul class="small">{done.map((a) => <li key={a.id}>{itemName(s, a.item)} — {a.status === 'settled' ? `arrematado por ${fmt(leading(a)?.amount ?? a.bids.find((b) => b.status === 'won')?.amount ?? 0)} (${a.bids.find((b) => b.status === 'won')?.bidder === ME ? 'você venceu' : playerName(a.bids.find((b) => b.status === 'won')?.bidder ?? '')})` : a.status}</li>)}</ul></section>}
    <p class="small muted">Lances reservam créditos imediatamente; quando você é superado, a reserva é liberada. Lances nos últimos 2 min prorrogam o fim (anti-sniping). Contas relacionadas não podem dar lances entre si. Durações e taxas: experimentais.</p>
  </>);
}

/* ---------------------------------------------------------------- buy orders */
function OrdersTab() {
  const s = useEcon();
  const [c, setC] = useState<OrderCriteria>({ characterId: 'kenshi' });
  const [price, setPrice] = useState(200);
  const [key, setKey] = useState(() => newOpKey('order'));
  const mine = Object.values(s.orders).filter((o) => o.buyer === ME);
  const book = Object.values(s.orders).filter((o) => o.status === 'open').sort((a, b) => b.maxPrice - a.maxPrice || a.createdAt - b.createdAt);
  const n = (k: keyof OrderCriteria, label: string, max: number) => <label class="field field--sm"><span class="label">{label}</span><input class="input" type="number" min={0} max={max} value={(c[k] as number) ?? 0} onInput={(e) => setC({ ...c, [k]: Number((e.target as HTMLInputElement).value) || undefined })} /></label>;
  return (<div class="two-col">
    <section class="panel panel--glass">
      <h2 class="panel__title">Criar ordem de compra</h2>
      <div class="filterbar">
        <select class="select" value={c.characterId ?? ''} onChange={(e) => setC({ ...c, characterId: (e.target as HTMLSelectElement).value || undefined })} aria-label="Personagem"><option value="">Qualquer personagem</option>{released().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <select class="select" value={c.rarity ?? ''} onChange={(e) => setC({ ...c, rarity: ((e.target as HTMLSelectElement).value || undefined) as CompRarity })} aria-label="Raridade"><option value="">Qualquer raridade</option>{COMP_RARITIES.map((r) => <option key={r} value={r}>{RARITY_PT[r]}</option>)}</select>
        {n('minIvPct', 'IV % mín.', 100)}{n('minForca', 'Força mín.', 15)}{n('minImpacto', 'Impacto mín.', 15)}{n('minTecnica', 'Técnica mín.', 15)}{n('minLevel', 'Nível mín.', 99)}
        <select class="select" value={c.finishId ?? ''} onChange={(e) => setC({ ...c, finishId: (e.target as HTMLSelectElement).value || undefined })} aria-label="Acabamento"><option value="">Qualquer acabamento</option>{ctx.cat.finishes.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <select class="select" value={c.editionId ?? ''} onChange={(e) => setC({ ...c, editionId: (e.target as HTMLSelectElement).value || undefined })} aria-label="Edição"><option value="">Qualquer edição</option>{ctx.cat.editions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <label class="field field--sm"><span class="label">Preço máximo</span><input class="input" type="number" min={1} value={price} onInput={(e) => setPrice(Number((e.target as HTMLInputElement).value) || 0)} /></label>
      </div>
      <p class="small muted">O preço máximo fica <b>reservado</b> até a ordem ser executada ou cancelada. Prioridade de execução: maior preço → mais antiga → identificador.</p>
      <Btn disabled={price <= 0 || price > myBalance('credits')} onClick={async () => { const r = await exec('market.order', { criteria: c, maxPrice: price }, key); toast(r.ok ? 'Ordem criada; créditos reservados.' : r.message); if (r.ok) setKey(newOpKey('order')); }}>Criar ordem ({fmt(price)})</Btn>
      <h3 class="panel__title" style="margin-top:16px">Suas ordens</h3>
      {mine.length === 0 ? <p class="small muted">Nenhuma.</p> : <ul class="small">{mine.map((o) => <li key={o.id}>{critText(o.criteria)} · até {fmt(o.maxPrice)} · <b>{o.status}</b>{o.status === 'open' && <> <button class="linklike" onClick={async () => { const r = await exec('market.cancelOrder', { orderId: o.id }, newOpKey('oc')); toast(r.ok ? 'Ordem cancelada; reserva liberada.' : r.message); }}>cancelar</button></>}</li>)}</ul>}
    </section>
    <section class="panel panel--glass"><h2 class="panel__title">Livro de ordens</h2>
      <table class="tbl"><thead><tr><th>Critérios</th><th>Comprador</th><th class="num">Preço</th></tr></thead><tbody>{book.map((o) => <tr key={o.id}><td>{critText(o.criteria)}</td><td>{o.buyer === ME ? 'você' : playerName(o.buyer)}</td><td class="num">{fmt(o.maxPrice)}</td></tr>)}</tbody></table>
      <p class="small muted">Para vender a uma ordem, use a aba Vender.</p></section>
  </div>);
}
const critText = (c: OrderCriteria) => [c.characterId && charOfEcon(c.characterId).name, c.rarity && RARITY_PT[c.rarity], c.minIvPct && `IV ≥ ${c.minIvPct}%`, c.minForca && `F ≥ ${c.minForca}`, c.minImpacto && `I ≥ ${c.minImpacto}`, c.minTecnica && `T ≥ ${c.minTecnica}`, c.minLevel && `nível ≥ ${c.minLevel}`, c.finishId && finishName(c.finishId), c.editionId].filter(Boolean).join(' · ') || 'qualquer';

/* ---------------------------------------------------------------- sell */
function SellTab({ preselect }: { preselect?: string }) {
  const s = useEcon();
  const [sel, setSel] = useState<string | null>(preselect ?? null);
  const [mode, setMode] = useState<'fixo' | 'leilao' | 'ordem'>('fixo');
  const [price, setPrice] = useState(300); const [inc, setInc] = useState(10); const [hours, setHours] = useState(6);
  const [key, setKey] = useState(() => newOpKey('sell'));
  const units = Object.values(s.units).filter((u) => u.owner === ME && !u.destroyed);
  const cos = Object.values(s.cosmetics).filter((c) => c.owner === ME && !c.destroyed && (c.kind === 'skin' || c.kind === 'skinFragment'));
  const myListings = Object.values(s.listings).filter((l) => l.seller === ME && l.status === 'open');
  const ref: ItemRef | null = sel ? (s.units[sel] ? { type: 'unit', id: sel } : s.cosmetics[sel] ? { type: 'cosmetic', id: sel } : null) : null;
  const u = ref?.type === 'unit' ? s.units[ref.id] : null;
  const best = u ? bestOrderFor(s, ctx, u, ME) : undefined;
  const go = async () => {
    if (!ref) return;
    const r = mode === 'fixo' ? await exec('market.list', { item: ref, price }, key)
      : mode === 'leilao' ? await exec('market.auction', { item: ref, startPrice: price, minIncrement: inc, durationHours: hours }, key)
      : await exec('market.fillOrder', { unitId: ref.id, ...(best ? { orderId: best.id } : {}) }, key);
    toast(r.ok ? (mode === 'ordem' ? 'Vendido para a ordem de compra.' : 'Anúncio publicado; item travado enquanto estiver à venda.') : r.message);
    if (r.ok) { setKey(newOpKey('sell')); setSel(null); audio.sfx('coin'); }
  };
  return (<div class="two-col">
    <section class="panel panel--glass"><h2 class="panel__title">Escolha o item</h2>
      <div class="pick-grid">{units.map((x) => { const m = summarizeUnit(x); return <button key={x.id} class={`pick ${sel === x.id ? 'is-on' : ''}`} disabled={x.locks.length > 0} onClick={() => setSel(x.id)}><span class="mini"><UnitCard unit={x} /></span><span class="small"><b>{m.name}</b> #{m.serial}<br />IV {m.ivPct}%</span><Locks locks={x.locks} /></button>; })}
        {cos.map((c) => <button key={c.id} class={`pick ${sel === c.id ? 'is-on' : ''}`} disabled={c.locks.length > 0 || !!c.equippedOn || c.provenance === 'premium'} onClick={() => setSel(c.id)}><span class="small"><b>{cosmeticLabel(c)}</b>{c.provenance === 'premium' ? <><br />premium: não transferível</> : c.equippedOn ? <><br />equipada</> : null}</span></button>)}</div>
    </section>
    <section class="panel panel--glass">
      {!ref ? <p class="small muted">Selecione uma unidade ou cosmético. Unidades travadas, protegidas ou em partida não podem ser anunciadas.</p> : <>
        <h2 class="panel__title">{itemName(s, ref)}</h2>
        <RefBox item={ref} />
        <div class="tabs" role="tablist">{(['fixo', 'leilao', 'ordem'] as const).map((m) => <button key={m} role="tab" class="tab" aria-selected={mode === m} disabled={m === 'ordem' && !u} onClick={() => setMode(m)}>{m === 'fixo' ? 'Preço fixo' : m === 'leilao' ? 'Leilão' : 'Vender p/ ordem'}</button>)}</div>
        {mode !== 'ordem' && <label class="field"><span class="label">{mode === 'fixo' ? 'Preço' : 'Lance inicial'}</span><input class="input" type="number" min={1} value={price} onInput={(e) => setPrice(Number((e.target as HTMLInputElement).value) || 0)} /></label>}
        {mode === 'leilao' && <div class="row"><label class="field"><span class="label">Incremento mínimo</span><input class="input" type="number" min={1} value={inc} onInput={(e) => setInc(Number((e.target as HTMLInputElement).value) || 1)} /></label><label class="field"><span class="label">Duração (h)</span><input class="input" type="number" min={1} max={24} value={hours} onInput={(e) => setHours(Number((e.target as HTMLInputElement).value) || 1)} /></label></div>}
        {mode === 'ordem' && (best ? <p>Melhor ordem compatível: <b>{fmt(best.maxPrice)}</b> de {playerName(best.buyer)} ({critText(best.criteria)}).</p> : <p class="small muted">Nenhuma ordem compatível no momento.</p>)}
        <dl class="kv small"><dt>Taxa (experimental)</dt><dd>{(ctx.cfg.fees[mode === 'fixo' ? 'listing' : mode === 'leilao' ? 'auction' : 'order'] * 100).toFixed(0)}% · {fmt(feeOf(ctx, mode === 'fixo' ? 'listing' : mode === 'leilao' ? 'auction' : 'order', mode === 'ordem' ? best?.maxPrice ?? 0 : price))} créditos</dd><dt>Você recebe</dt><dd class="num">{fmt((mode === 'ordem' ? best?.maxPrice ?? 0 : price) - feeOf(ctx, mode === 'fixo' ? 'listing' : mode === 'leilao' ? 'auction' : 'order', mode === 'ordem' ? best?.maxPrice ?? 0 : price))}</dd></dl>
        <Btn class="btn--cta" disabled={mode === 'ordem' ? !best : price <= 0} onClick={go}>{mode === 'ordem' ? 'Vender agora' : 'Publicar'}</Btn>
      </>}
      <h3 class="panel__title" style="margin-top:16px">Seus anúncios</h3>
      {myListings.length === 0 ? <p class="small muted">Nenhum.</p> : <ul class="small">{myListings.map((l) => <li key={l.id}>{itemName(s, l.item)} · {fmt(l.price)} <button class="linklike" onClick={async () => { const r = await exec('market.cancelListing', { listingId: l.id }, newOpKey('ul')); toast(r.ok ? 'Anúncio cancelado; item destravado.' : r.message); }}>cancelar</button></li>)}</ul>}
    </section>
  </div>);
}

/* ---------------------------------------------------------------- trades (between real accounts) */
function TradeTab() {
  const s = useEcon();
  const [who, setWho] = useState('');
  const open = Object.values(s.trades).filter((t) => t.status === 'open' && (t.a === ME || t.b === ME));
  const past = Object.values(s.trades).filter((t) => t.status !== 'open' && (t.a === ME || t.b === ME)).slice(-5).reverse();
  const start = async () => {
    const r = await api<{ id: string | null; name?: string }>('GET', `/api/players?username=${encodeURIComponent(who.trim())}`).catch(() => ({ id: null }));
    if (!r.id) { toast('Jogador não encontrado (use o nome de usuário exato).'); return; }
    const o = await exec('trade.open', { withPlayer: r.id }, newOpKey('trade')); if (!o.ok) toast(o.message);
  };
  return (<>
    <p class="small muted">Troca direta entre contas reais deste servidor: só unidades e cosméticos elegíveis, <b>sem créditos e sem taxa</b>. Qualquer alteração reinicia as confirmações; os dois lados confirmam a MESMA versão; a transferência é atômica no servidor. Míticos não são negociáveis.</p>
    <div class="row" style="margin:12px 0"><input class="input" placeholder="Usuário da outra conta" value={who} onInput={(e) => setWho((e.target as HTMLInputElement).value)} aria-label="Usuário da contraparte" style="max-width:240px" />
      <Btn disabled={who.trim().length < 3} onClick={start}>Abrir troca</Btn><Btn variant="ghost" size="sm" icon="refresh" onClick={() => refresh().catch(() => {})}>Atualizar</Btn></div>
    {open.map((t) => <TradeRoom key={t.id} t={t} />)}
    {past.length > 0 && <section class="panel panel--glass" style="margin-top:16px"><h2 class="panel__title">Trocas anteriores</h2><ul class="small">{past.map((t) => { const me = t.a === ME ? 'a' : 'b', ot = me === 'a' ? 'b' : 'a'; return <li key={t.id}>{playerName(t[ot])} · {t.status} · você deu {t.offer[me].units.length + t.offer[me].cosmetics.length} item(ns), recebeu {t.offer[ot].units.length + t.offer[ot].cosmetics.length}</li>; })}</ul></section>}
  </>);
}
function TradeRoom({ t }: { t: Trade }) {
  const s = useEcon();
  const me = t.a === ME ? 'a' : 'b'; const ot = me === 'a' ? 'b' : 'a';
  const myUnits = Object.values(s.units).filter((u) => u.owner === ME && !u.destroyed && (!u.locks.length || u.locks.every((l) => l === 'trade')));
  const toggle = async (id: string) => { const cur = t.offer[me].units; const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]; const r = await exec('trade.offer', { tradeId: t.id, units: next, cosmetics: t.offer[me].cosmetics }, newOpKey('offer')); if (!r.ok) toast(r.message); };
  const confirm = async () => { const r = await exec<{ status: string }>('trade.confirm', { tradeId: t.id, version: t.version }, newOpKey('tc')); toast(!r.ok ? r.message : r.value.status === 'done' ? 'Troca concluída (transferência atômica).' : 'Você confirmou. Aguardando a outra conta confirmar a mesma versão.'); };
  const side = (ids: string[], who: string) => <div class="trade__side"><h3 class="panel__title">{who}</h3>{ids.length === 0 ? <p class="small muted">Nada oferecido.</p> : <div class="pick-grid">{ids.map((id) => s.units[id] ? <div key={id} class="pick"><span class="mini"><UnitCard unit={s.units[id]} /></span><span class="small">{itemName(s, { type: 'unit', id })} · IV {summarizeUnit(s.units[id]).ivPct}%</span></div> : null)}</div>}</div>;
  return (
    <section class="panel panel--glass trade" data-testid="trade-room">
      <div class="row"><h2 class="panel__title grow">Troca com {playerName(t[ot])} · versão {t.version}</h2><span class="small">Você: {t.confirmed[me] === t.version ? 'confirmado' : 'pendente'} · {playerName(t[ot])}: {t.confirmed[ot] === t.version ? 'confirmado' : 'pendente'}</span></div>
      <div class="trade__grid">{side(t.offer[me].units, 'Sua oferta')}{side(t.offer[ot].units, `Oferta de ${playerName(t[ot])}`)}</div>
      <details class="small"><summary>Escolher o que oferecer</summary><div class="pick-grid">{myUnits.map((u) => <button key={u.id} class={`pick ${t.offer[me].units.includes(u.id) ? 'is-on' : ''}`} onClick={() => toggle(u.id)}><span class="mini"><UnitCard unit={u} /></span><span class="small">{itemName(s, { type: 'unit', id: u.id })}</span></button>)}</div></details>
      <div class="row row--wrap"><span class="grow" />
        <Btn variant="ghost" size="sm" onClick={async () => { const r = await exec('trade.cancel', { tradeId: t.id }, newOpKey('tx')); toast(r.ok ? 'Troca cancelada; itens destravados.' : r.message); }}>Cancelar</Btn>
        <Btn class="btn--cta" disabled={t.confirmed[me] === t.version || (!t.offer.a.units.length && !t.offer.b.units.length && !t.offer.a.cosmetics.length && !t.offer.b.cosmetics.length)} onClick={confirm}>Confirmar versão {t.version}</Btn></div>
    </section>
  );
}

/* ---------------------------------------------------------------- history & reference prices */
function HistoryTab() {
  const s = useEcon();
  // default: the launched character with the most units in this local universe (legacy characters are not listed)
  const [ch, setCh] = useState(() => { const n = (id: string) => Object.values(s.units).filter((u) => u.characterId === id && !u.destroyed).length; return released().slice().sort((a, b) => n(b.id) - n(a.id))[0]?.id ?? ''; });
  const [band, setBand] = useState('');
  const mine = s.sales.filter((x) => x.buyer === ME || x.seller === ME).slice().reverse();
  const buckets = [...new Set(s.sales.map((x) => x.bucket))].filter((b) => b.startsWith(`u|${ch}|`) && (!band || b.includes(`iv:${band}`)));
  const allBuckets = [...new Set(Object.values(s.units).filter((u) => u.characterId === ch && !u.destroyed).map((u) => bucketOf(s, ctx, { type: 'unit', id: u.id })))];
  const show = [...new Set([...buckets, ...allBuckets.filter((b) => !band || b.includes(`iv:${band}`))])];
  return (<div class="stack">
    <section class="panel panel--glass"><h2 class="panel__title">Preço de referência por grupo de unidades semelhantes</h2>
      <p class="small muted">Calculado com as vendas registradas no servidor (últimas 300). Unidades de IV baixo e perfeitas ficam em grupos separados (personagem · faixa de IV · treino · edição · acabamento). Vendas suspeitas são excluídas. Abaixo de {ctx.cfg.reference.minSamples} vendas válidas: “sem dados confiáveis”.</p>
      <div class="filterbar"><select class="select" value={ch} onChange={(e) => setCh((e.target as HTMLSelectElement).value)} aria-label="Personagem">{released().map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select class="select" value={band} onChange={(e) => setBand((e.target as HTMLSelectElement).value)} aria-label="Faixa de IV"><option value="">Todas as faixas</option>{['0-50', '50-80', '80-95', '95-100', 'perfeito'].map((b) => <option key={b} value={b}>{b}</option>)}</select></div>
      {show.length === 0 ? <p class="small muted">Sem unidades nem vendas deste personagem.</p> : show.map((b) => <RefRow key={b} bucket={b} />)}
    </section>
    <section class="panel panel--glass"><h2 class="panel__title">Suas transações</h2>
      {mine.length === 0 ? <p class="small muted">Nenhuma ainda.</p> : <table class="tbl"><thead><tr><th>Quando</th><th>Canal</th><th>Item</th><th>Papel</th><th class="num">Preço</th><th class="num">Taxa</th></tr></thead><tbody>{mine.map((x) => <tr key={x.id}><td>{new Date(x.at).toLocaleString('pt-BR')}</td><td>{x.channel}</td><td>{itemName(s, x.item)}</td><td>{x.seller === ME ? 'venda' : 'compra'}</td><td class="num">{fmt(x.price)}</td><td class="num">{fmt(x.fee)}</td></tr>)}</tbody></table>}
    </section>
    <section class="panel panel--glass"><h2 class="panel__title">Vendas recentes no mercado</h2>
      <table class="tbl"><thead><tr><th>Item</th><th class="num">Preço</th><th>Situação</th></tr></thead><tbody>{s.sales.slice(-15).reverse().map((x) => <tr key={x.id}><td>{itemName(s, x.item)}</td><td class="num">{fmt(x.price)}</td><td>{x.suspicious ? <span class="warn">Excluída da referência: {x.suspicious}</span> : 'válida'}</td></tr>)}</tbody></table>
    </section>
  </div>);
}
function RefRow({ bucket }: { bucket: string }) {
  const s = useEcon(); const r = referencePrice(s, ctx, bucket);
  const pts = r.series; const max = Math.max(1, ...pts.map((p) => p.price)), min = Math.min(...pts.map((p) => p.price), max);
  return (
    <div class="refrow">
      <div class="small"><b>{bucket.split('|').slice(2).join(' · ')}</b> · {r.activeListings} anúncio(s) ativo(s) · volume {fmt(r.volume)}</div>
      {r.reliable ? <div class="small">Mediana <b class="num">{fmt(r.median!)}</b> · média {fmt(r.mean!)} · mín {fmt(r.min!)} · máx {fmt(r.max!)} · n={r.n} ({r.excluded} excluída(s))</div> : <div class="small warn">{r.message}</div>}
      {pts.length >= 2 && <svg class="spark" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={`Vendas reais registradas localmente: ${pts.length}`}><polyline fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" points={pts.map((p, i) => `${(i / (pts.length - 1)) * 100},${38 - ((p.price - min) / (max - min || 1)) * 34}`).join(' ')} /></svg>}
    </div>
  );
}
