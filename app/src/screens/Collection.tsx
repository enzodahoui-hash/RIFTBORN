import { useMemo, useState } from 'preact/hooks';
import { Btn, Modal } from '@/ui/common';
import { Card } from '@/cards/Card';
import { toCardView, type CardView } from '@/cards/viewModel';
import { useMyUnits, ownedCharacters, rawUnit } from '@/inventory/units';
import { CHARACTERS } from '@/demo/characters';
import { FINISH_LIST, FINISHES, ORIGIN_LIST, ORIGINS, RARITY_LIST, RARITIES } from '@/config/universe';
import { OriginSymbol } from '@/art/emblems';
import { ArtLayer, Silhouette } from '@/art/CharacterArt';
import { RASTER_ART } from '@/art/rasterArt';
import { originEmblem, relicArt } from '@/config/assetCatalog';
import { libraryStore, toggleIn } from '@/state/stores';
import { useStore } from '@/state/store';
import { Icon } from '@/art/icons';
import { PROVISIONAL } from '@/config/provisional';
import { toast } from '@/ui/toast';

type Sort = 'rarity' | 'name' | 'iv' | 'finish';
const WIDE = '(min-width: 1180px)';

/** Portrait tile of one owned unit (reference "Galeria da Coleção"): art, rarity gem, name, origin emblem, IV. */
function Tile({ v, selected, onPick }: { v: CardView; selected: boolean; onPick: () => void }) {
  const rar = RARITIES[v.rarity]; const em = originEmblem(v.origin); const raster = RASTER_ART[v.characterId]?.full;
  return (
    <button type="button" class={`ctile r-${v.rarity} ${selected ? 'is-sel' : ''}`} style={`--rar:${rar.main};--rar-l:${rar.light}`} onClick={onPick}
      aria-pressed={selected} aria-label={`${v.name}, ${rar.name}, ${ORIGINS[v.origin].name}, IV ${v.ivPct}%`}>
      <span class="ctile__art">
        {raster ? <img src={raster.src} srcSet={raster.srcSet} sizes="200px" alt="" loading="lazy" decoding="async" style={`object-position:${raster.focal ?? '50% 20%'}`} />
          : <><ArtLayer characterId={v.characterId} origin={v.origin} skin={v.skin} layer="far" u={`t${v.key}f`} /><ArtLayer characterId={v.characterId} origin={v.origin} skin={v.skin} layer="mid" u={`t${v.key}m`} /><ArtLayer characterId={v.characterId} origin={v.origin} skin={v.skin} layer="char" u={`t${v.key}c`} /></>}
      </span>
      <span class="ctile__gem" aria-hidden="true" />
      <span class="ctile__name">{v.name}</span>
      <span class="ctile__origin" aria-hidden="true">{em ? <img src={em.src} alt="" /> : <OriginSymbol origin={v.origin} size={20} />}</span>
      <span class="ctile__iv" aria-hidden="true"><small>IV</small>{v.ivPct}</span>
      {!raster && <span class="ctile__ph" aria-hidden="true">arte oficial pendente</span>}
    </button>
  );
}

export default function Collection() {
  const lib = useStore(libraryStore);
  const [q, setQ] = useState(''); const [origin, setOrigin] = useState<string>(''); const [rar, setRar] = useState(''); const [fin, setFin] = useState('');
  const [sort, setSort] = useState<Sort>('rarity'); const [onlyFav, setOnlyFav] = useState(false);
  const [cmp, setCmp] = useState<string[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const [dense, setDense] = useState(false);
  const units = useMyUnits();
  const views = useMemo(() => units.map(toCardView), [units]);
  const owned = ownedCharacters();
  const base = useMemo(() => views.filter(v => (!q || v.name.toLowerCase().includes(q.toLowerCase())) && (!origin || v.origin === origin) && (!fin || v.finish === fin) && (!onlyFav || lib.favorites.includes(v.key))), [views, q, origin, fin, onlyFav, lib.favorites]);
  const list = useMemo(() => [...base.filter(v => !rar || v.rarity === rar)].sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'iv' ? b.ivPct - a.ivPct : sort === 'finish' ? a.finish.localeCompare(b.finish) : RARITIES[b.rarity].tier - RARITIES[a.rarity].tier || a.name.localeCompare(b.name)), [base, rar, sort]);
  const official = CHARACTERS.filter(c => c.status === 'oficial');
  const foundOfficial = official.filter(c => owned.has(c.id)).length;
  const pct = official.length ? Math.round((foundOfficial / official.length) * 100) : 0;
  const locked = official.filter(c => !owned.has(c.id));
  const toggleCmp = (v: CardView) => setCmp(c => c.includes(v.key) ? c.filter(x => x !== v.key) : c.length >= PROVISIONAL.compareMax ? [c[1], v.key] : [...c, v.key]);
  const cmpViews = cmp.map(k => views.find(v => v.key === k)!).filter(Boolean);
  const cur = list.find(v => v.key === sel) ?? list[0];
  const pick = (v: CardView) => { if (matchMedia(WIDE).matches) setSel(v.key); else location.hash = `#/inspect/${v.key}`; };
  const clear = () => { setQ(''); setOrigin(''); setRar(''); setFin(''); setOnlyFav(false); };
  const hero = relicArt('eclipse');
  const curRaster = cur ? RASTER_ART[cur.characterId]?.full : undefined;
  const curRaw = cur ? rawUnit(cur.key) : undefined;

  return (
    <div class="screen coll rcoll">
      <aside class="rcoll__hero orn" aria-label="Resumo da coleção">
        <div class="rcoll__heroart" aria-hidden="true">{hero && <img src={hero.src} alt="" decoding="async" />}</div>
        <h1 class="rcoll__title">Galeria da coleção</h1>
        <p class="rcoll__lead">Todos os personagens que você já conquistou em RIFTBORN.</p>
        <p class="small rcoll__units">{units.length} unidade(s) suas no servidor. Unidades anunciadas, em leilão ou em troca aparecem com cadeado.</p>
        <div class="rcoll__progress orn" role="group" aria-label="Progresso da coleção">
          <Icon name="collection" size={30} />
          <span><small>Coleção</small><b class="num">{foundOfficial} / {official.length}</b></span>
          <span class="rcoll__bar" role="progressbar" aria-label="Personagens oficiais obtidos" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={`width:${pct}%`} /></span>
          <b class="num rcoll__pct">{pct}%</b>
        </div>
      </aside>

      <section class="rcoll__center orn" aria-label="Suas cartas">
        <div class="rcoll__pills" role="group" aria-label="Filtrar por raridade">
          <button type="button" class={`rpill ${rar === '' ? 'is-on' : ''}`} aria-pressed={rar === ''} onClick={() => setRar('')} style="--rar:#c38bff">Todos ({base.length})</button>
          {RARITY_LIST.map(r => { const n = base.filter(v => v.rarity === r.id).length; return (
            <button type="button" key={r.id} class={`rpill ${rar === r.id ? 'is-on' : ''}`} aria-pressed={rar === r.id} onClick={() => setRar(rar === r.id ? '' : r.id)} style={`--rar:${r.main};--rar-l:${r.light}`}>{r.name} ({n})</button>); })}
        </div>
        <div class="rcoll__filters">
          <label class="field grow"><span class="sr-only">Buscar</span><span class="input-icon"><Icon name="search" size={18} /><input class="input" placeholder="Buscar personagem..." value={q} onInput={e => setQ((e.target as HTMLInputElement).value)} aria-label="Buscar personagem" /></span></label>
          <select class="select" value={origin} onChange={e => setOrigin((e.target as HTMLSelectElement).value)} aria-label="Origem"><option value="">Todas as origens</option>{ORIGIN_LIST.map(o => <option value={o.id}>{o.legacy ? `${o.name} (legado)` : o.name}</option>)}</select>
          <select class="select" value={fin} onChange={e => setFin((e.target as HTMLSelectElement).value)} aria-label="Acabamento"><option value="">Todos os acabamentos</option>{FINISH_LIST.map(o => <option value={o.id}>{o.name}</option>)}</select>
          <select class="select" value={sort} onChange={e => setSort((e.target as HTMLSelectElement).value as Sort)} aria-label="Ordenar"><option value="rarity">Ordenar: raridade</option><option value="name">Nome</option><option value="iv">IV</option><option value="finish">Acabamento</option></select>
          <button class={`rsq ${onlyFav ? 'is-on' : ''}`} aria-pressed={onlyFav} onClick={() => setOnlyFav(!onlyFav)} title="Só favoritas"><Icon name="heart" size={18} /><span class="sr-only">Favoritas</span></button>
          <button class="rsq" aria-pressed={dense} onClick={() => setDense(!dense)} title={dense ? 'Cartas grandes' : 'Cartas pequenas'}><Icon name={dense ? 'grid' : 'stack'} size={18} /><span class="sr-only">Grade compacta</span></button>
        </div>

        {cmpViews.length > 0 && (
          <div class="cmp panel panel--glass">
            <div class="row"><h3 class="panel__title grow">Comparar cópias</h3><Btn size="sm" variant="ghost" onClick={() => setCmp([])}>Limpar</Btn></div>
            <div class="cmp__row">{cmpViews.map(v => (
              <div class="cmp__col" key={v.key}><div class="cmp__card"><Card view={v} variant="compact" /></div>
                <dl class="kv"><dt>Poder</dt><dd class="num">{v.power}</dd><dt>Dano</dt><dd class="num">{v.damage}</dd><dt>IV</dt><dd class="num">{v.ivPct}%</dd><dt>Acabamento</dt><dd>{FINISHES[v.finish].name}</dd><dt>Série</dt><dd class="num">{v.serial ? `${v.serial.n}/${v.serial.of}` : '—'}</dd></dl></div>))}
              {cmpViews.length === 1 && <p class="small muted">Escolha outra cópia para comparar.</p>}</div>
          </div>
        )}

        {list.length === 0 ? <div class="empty"><Icon name="search" size={32} /><p>Nenhuma carta com esses filtros.</p><Btn variant="secondary" size="sm" onClick={clear}>Limpar filtros</Btn></div> : (
          <div class={`cgrid rgrid ${dense ? 'is-dense' : ''}`} role="list">
            {list.map(v => {
              const fav = lib.favorites.includes(v.key); const lockedU = !!rawUnit(v.key)?.locks.length;
              return (
                <div class="cgrid__item" role="listitem" key={v.key}>
                  <Tile v={v} selected={cur?.key === v.key} onPick={() => pick(v)} />
                  {lockedU && <span class="ctile__lock" title="Anunciada, em leilão ou em troca"><Icon name="lock" size={14} /></span>}
                  <div class="ctile__acts">
                    <button class={`ctile__act ${fav ? 'is-on' : ''}`} aria-pressed={fav} aria-label={`Favoritar ${v.name}`} onClick={() => libraryStore.set(s => ({ ...s, favorites: toggleIn(s.favorites, v.key) }))}><Icon name="heart" size={14} /></button>
                    <button class={`ctile__act ${cmp.includes(v.key) ? 'is-on' : ''}`} aria-pressed={cmp.includes(v.key)} aria-label={`Comparar ${v.name}`} onClick={() => toggleCmp(v)}><Icon name="compare" size={14} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <h2 class="rcoll__sub">Ainda não obtidos <small>({locked.length})</small></h2>
        <p class="small muted" style="margin-bottom:12px">Obtenha novos personagens abrindo relicários, no mercado ou com fragmentos.</p>
        <div class="locked-row rlocked">{locked.map(c => <a key={c.id} class="locked" href="#/relics" onClick={() => toast('Novos personagens vêm de relicários, do mercado ou de fragmentos.')}><div class="locked__art"><Silhouette characterId={c.id} u={`lk-${c.id}`} /><span class="locked__sym">{originEmblem(c.origin) ? <img src={originEmblem(c.origin)!.src} alt="" width={44} height={44} style="mix-blend-mode:lighten;object-fit:contain" /> : <OriginSymbol origin={c.origin} size={40} />}</span><span class="locked__q">?</span></div><span>{ORIGINS[c.origin].name}</span></a>)}</div>
      </section>

      {cur && (
        <aside class="rcoll__detail orn" aria-label={`Detalhes de ${cur.name}`}>
          <div class={`rdet__art r-${cur.rarity}`}>
            {curRaster ? <img src={curRaster.src} srcSet={curRaster.srcSet} sizes="380px" alt={`Arte de ${cur.name}`} decoding="async" style={`object-position:${curRaster.focal ?? '50% 20%'}`} />
              : <div class="rdet__card"><Card view={cur} variant="compact" interactive={false} /></div>}
            <span class="rdet__crown" aria-hidden="true"><OriginSymbol origin={cur.origin} size={30} /></span>
          </div>
          <h2 class="rdet__name">{cur.name}</h2>
          <div class="rdet__meta">
            <span>{originEmblem(cur.origin) ? <img src={originEmblem(cur.origin)!.src} alt="" /> : <OriginSymbol origin={cur.origin} size={20} />}{ORIGINS[cur.origin].name}</span>
            <span><i class="rdet__gem" style={`--rar:${RARITIES[cur.rarity].main}`} />{RARITIES[cur.rarity].name}</span>
          </div>
          <div class="rdet__stars" role="img" aria-label={`${cur.stars} de ${PROVISIONAL.maxStars} estrelas`}>{Array.from({ length: PROVISIONAL.maxStars }, (_, i) => <Icon name="star" size={20} class={i < cur.stars ? 'on' : 'off'} />)}</div>
          <p class="rdet__text"><b>{cur.abilityName}.</b> {cur.abilityText}</p>
          <dl class="rdet__stats">
            <div><dt><Icon name="fury" size={16} />Poder</dt><dd class="num">{cur.power}</dd></div>
            <div><dt><Icon name="life" size={16} />Dano</dt><dd class="num">{cur.damage}</dd></div>
            <div><dt><Icon name="gem" size={16} />IV</dt><dd class="num">{cur.ivPct}%</dd></div>
            <div><dt><Icon name="star" size={16} />Nível</dt><dd class="num">{curRaw?.level ?? 1}</dd></div>
          </dl>
          <p class="small muted rdet__fine">{FINISHES[cur.finish].name} · {cur.skinName}{cur.serial ? ` · nº ${cur.serial.n}/${cur.serial.of}` : ''} · valores provisórios</p>
          <div class="rdet__btns">
            {curRaster ? <button class="rf-btn rf-btn--gold" onClick={() => setFull(true)}><Icon name="gallery" size={20} />Ver arte completa</button>
              : <p class="small muted rdet__note">Arte final deste personagem ainda não aprovada.</p>}
            <a class="rf-btn rf-btn--violet" href={`#/inspect/${cur.key}`}><Icon name="info" size={20} />Detalhes</a>
          </div>
        </aside>
      )}
      {full && cur && curRaster && <Modal title={cur.name} onClose={() => setFull(false)}><img class="rdet__fullimg" src={curRaster.src} srcSet={curRaster.srcSet} sizes="90vw" alt={`Arte completa de ${cur.name}`} /></Modal>}
    </div>
  );
}
