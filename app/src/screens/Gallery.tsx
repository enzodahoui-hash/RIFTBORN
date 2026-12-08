import { useMemo, useState } from 'preact/hooks';
import { Btn, Modal, PageHead } from '@/ui/common';
import { Icon } from '@/art/icons';
import { toast } from '@/ui/toast';
import { discardUnit, discardNeedsAck, discardValue, setProtected, craftUnitFromFragments, grantBoundEdition } from '@/economy/inventory.ts';
import { inspectUnit } from '@/economy/scarcity.ts';
import { COMP_RARITIES, type CompRarity, type Unit } from '@/economy/types.ts';
import { ctx, ME, run, newOpKey, myBalance, playerName } from '@/econ-client/host';
import { useEcon } from '@/econ-client/useEcon';
import { UnitCard, IvBadge, Locks, DemoBanner } from '@/econ-client/ui';
import { summarizeUnit, RARITY_PT, charOfEcon, originName, finishName, skinName, fmt } from '@/econ-client/view';

type Sort = 'recentes' | 'iv' | 'raridade' | 'personagem';
export default function Gallery({ params }: { params: string[] }) {
  const s = useEcon();
  const [rar, setRar] = useState<CompRarity | ''>('');
  const [sort, setSort] = useState<Sort>('recentes');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(params[0] ?? null);
  const units = useMemo(() => {
    const list = Object.values(s.units).filter((u) => u.owner === ME && !u.destroyed)
      .filter((u) => !rar || charOfEcon(u.characterId).rarity === rar)
      .filter((u) => !q || charOfEcon(u.characterId).name.toLowerCase().includes(q.toLowerCase()));
    const iv = (u: Unit) => u.iv.forca + u.iv.impacto + u.iv.tecnica;
    return list.sort((a, b) => sort === 'iv' ? iv(b) - iv(a) : sort === 'raridade' ? COMP_RARITIES.indexOf(charOfEcon(b.characterId).rarity) - COMP_RARITIES.indexOf(charOfEcon(a.characterId).rarity)
      : sort === 'personagem' ? a.characterId.localeCompare(b.characterId) : b.createdAt - a.createdAt);
  }, [s.units, rar, sort, q]);
  const fragChars = ctx.cat.characters.filter((c) => c.status === 'lancado' && myBalance(`charFrag:${c.id}`) > 0);
  const cur = sel ? s.units[sel] : null;

  return (
    <div class="screen gallery">
      <PageHead eyebrow="Sede · Galeria" title="Galeria da" em="Coleção" sub="Unidades individuais obtidas na economia local (relicários, fragmentos, mercado, trocas)." accent="#d9a441" />
      <DemoBanner>Universo econômico LOCAL de demonstração (este navegador). A coleção das Etapas 01–02 continua em “Coleção”.</DemoBanner>
      <div class="filterbar">
        <input class="input" placeholder="Buscar personagem" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} aria-label="Buscar personagem" />
        <select class="select" value={rar} onChange={(e) => setRar((e.target as HTMLSelectElement).value as CompRarity)} aria-label="Raridade"><option value="">Todas as raridades</option>{COMP_RARITIES.map((r) => <option key={r} value={r}>{RARITY_PT[r]}</option>)}</select>
        <select class="select" value={sort} onChange={(e) => setSort((e.target as HTMLSelectElement).value as Sort)} aria-label="Ordenar"><option value="recentes">Mais recentes</option><option value="iv">Maior IV</option><option value="raridade">Raridade</option><option value="personagem">Personagem</option></select>
        <span class="small muted">{units.length} unidade(s)</span>
      </div>
      {units.length === 0 ? <div class="empty"><Icon name="relic" size={32} /><p>Nenhuma unidade ainda. Abra relicários na Câmara.</p><Btn href="#/relics" icon="relic">Ir à Câmara</Btn></div> :
        <div class="ugrid">{units.map((u) => { const m = summarizeUnit(u); return (
          <div key={u.id} class="ucell"><UnitCard unit={u} onClick={() => setSel(u.id)} />
            <div class="ucell__meta"><b>{m.name}</b><IvBadge pct={m.ivPct} perfect={m.perfect} zero={m.zero} /><span class="small muted">#{m.serial} · {m.finish}{m.edition ? ` · ${m.edition}` : ''}</span><Locks locks={m.locks} /></div></div>); })}</div>}

      {fragChars.length > 0 && <section class="panel panel--glass" style="margin-top:20px"><h2 class="panel__title">Fragmentos de personagem (aquisição direcionada)</h2>
        <p class="small muted">Previsível e sem pity oculto. A unidade criada tem IV sorteado normalmente — não garante perfeição.</p>
        <table class="tbl"><thead><tr><th>Personagem</th><th class="num">Fragmentos</th><th class="num">Custo</th><th /></tr></thead><tbody>{fragChars.map((c) => { const have = myBalance(`charFrag:${c.id}`), cost = ctx.cfg.fragmentsToUnit[c.rarity]; return (
          <tr key={c.id}><td>{c.name} <span class="small muted">{RARITY_PT[c.rarity]}</span></td><td class="num">{have}</td><td class="num">{cost}</td><td><Btn size="sm" disabled={have < cost} onClick={() => { const k = newOpKey('craft'); const r = run((st) => craftUnitFromFragments(st, ctx, k, ME, c.id)); toast(r.ok ? `${c.name} recrutado.` : r.message); }}>Recrutar</Btn></td></tr>); })}</tbody></table></section>}
      {cur && <UnitModal unit={cur} onClose={() => setSel(null)} />}
    </div>
  );
}

function UnitModal({ unit, onClose }: { unit: Unit; onClose: () => void }) {
  const s = useEcon();
  const ins = inspectUnit(s, unit.id, unit.bound?.editionId ? ctx.cat.editions.find((e) => e.id === unit.bound!.editionId)?.cap : undefined)!;
  const c = charOfEcon(unit.characterId);
  const [discard, setDiscard] = useState<null | 'credits' | 'fragments'>(null);
  const [typed, setTyped] = useState('');
  const [key] = useState(() => newOpKey('discard'));
  const prot = unit.locks.includes('protected');
  const why = discardNeedsAck(ctx, unit);
  const owner = unit.owner === ME;
  const doDiscard = () => {
    if (!discard) return;
    const r = run((st) => discardUnit(st, ctx, key, ME, unit.id, discard, why.length ? unit.id : undefined));
    if (!r.ok) { toast(r.message); return; }
    toast(`Unidade descartada: +${r.value.value} ${discard === 'credits' ? 'créditos' : 'fragmentos'}.`); onClose();
  };
  const sc = ins.scarcity;
  return (
    <Modal title={`${c.name} · emissão #${unit.serial}`} onClose={onClose}>
      <div class="umodal">
        <div class="umodal__card"><UnitCard unit={unit} variant="inspect" /></div>
        <div class="stack">
          <p><span class={`rbadge r-${c.rarity}`}>{RARITY_PT[c.rarity]}</span> {originName(c.origin)} · {finishName(unit.finishId)} · <IvBadge pct={ins.ivPct} perfect={ins.perfect} zero={ins.zero} /> <Locks locks={unit.locks} /></p>
          <div>{([['Força', unit.iv.forca], ['Impacto', unit.iv.impacto], ['Técnica', unit.iv.tecnica]] as const).map(([k, v]) => <div key={k} class="ivrow"><span>{k}</span><div class="ivbar"><i style={`--v:${(v / 15) * 100}%`} /></div><b class="num">{v}/15</b></div>)}</div>
          <dl class="kv small">
            <dt>ID</dt><dd>{unit.id}</dd><dt>Padrão (semente)</dt><dd class="num">{unit.patternSeed}</dd><dt>Nível · treino · maestria</dt><dd>{unit.level} · {unit.training} · {unit.mastery} <span class="muted">(fórmulas não definidas)</span></dd>
            <dt>Skin</dt><dd>{unit.bound ? `${skinName(unit.bound.skinDefId)} (vinculada, nº ${unit.bound.serial}${ins.editionCap ? `/${ins.editionCap}` : ''})` : unit.equippedSkin ? skinName(s.cosmetics[unit.equippedSkin]?.defId ?? '') : 'Original'}</dd>
            <dt>Origem da aquisição</dt><dd>{unit.source}{unit.relicId ? ` · relicário ${unit.relicId}` : ''}{unit.tableVersion ? ` · tabela ${unit.tableVersion}` : ''}</dd><dt>Emitida em</dt><dd>{new Date(unit.createdAt).toLocaleString('pt-BR')}</dd>
          </dl>
          <h3 class="panel__title">Escassez estatística</h3>
          <p class="small muted">{ins.disclaimer}</p>
          <dl class="kv small"><dt>Emitidas</dt><dd class="num">{sc.issued}</dd><dt>Existentes</dt><dd class="num">{sc.existing}</dd><dt>Destruídas</dt><dd class="num">{sc.destroyed}</dd><dt>Perfeitas (existentes)</dt><dd class="num">{sc.perfectExisting}</dd>
            <dt>Mesmo acabamento</dt><dd class="num">{ins.sameFinishExisting}</dd>{ins.editionIssued != null && <><dt>Edição emitida</dt><dd class="num">{ins.editionIssued}{ins.editionCap ? ` / teto ${ins.editionCap}` : ''}</dd></>}</dl>
          <div class="ivhist" aria-label="Distribuição de IV das unidades existentes">{Object.entries(sc.ivHistogram).map(([b, n]) => <div key={b} class="ivhist__bar"><i style={`--h:${sc.existing ? (n / sc.existing) * 100 : 0}%`} /><span>{b}</span><b class="num">{n}</b></div>)}</div>
          <h3 class="panel__title">Histórico de posse</h3>
          <ol class="small hist">{unit.history.map((h, i) => <li key={i}>{new Date(h.at).toLocaleString('pt-BR')} — {h.text}{h.to ? ` → ${playerName(h.to)}` : ''}</li>)}</ol>
          {owner && <div class="row row--wrap">
            <Btn size="sm" variant="secondary" icon={prot ? 'unlock' : 'lock'} onClick={() => { const k = newOpKey('protect'); const r = run((st) => setProtected(st, k, ME, unit.id, !prot)); if (!r.ok) toast(r.message); }}>{prot ? 'Remover proteção' : 'Proteger'}</Btn>
            <Btn size="sm" variant="secondary" href={`#/market/vender/${unit.id}`} icon="market">Vender…</Btn>
            {!unit.bound && ctx.cat.skins.some((x) => x.characterId === unit.characterId && x.binding === 'vinculada') && <Btn size="sm" variant="ghost" title="Simulação de concessão de evento (demo)" onClick={() => { const k = newOpKey('ed'); const sk = ctx.cat.skins.find((x) => x.characterId === unit.characterId && x.binding === 'vinculada')!; const r = run((st) => grantBoundEdition(st, ctx, k, ME, unit.id, sk.id)); toast(r.ok ? `Edição vinculada nº ${r.value.serial}.` : r.message); }}>Simular edição de evento (demo)</Btn>}
            <span class="grow" />
            <Btn size="sm" variant="danger" disabled={prot || unit.locks.length > 0} onClick={() => setDiscard('credits')}>Descartar…</Btn>
          </div>}
          {discard && (
            <div class="panel panel--flat stack" role="group" aria-label="Confirmar descarte">
              <b>Descartar {c.name} #{unit.serial}? Esta ação é irreversível.</b>
              <div class="tabs" role="tablist"><button role="tab" class="tab" aria-selected={discard === 'credits'} onClick={() => setDiscard('credits')}>Por créditos ({discardValue(ctx, unit, 'credits')})</button><button role="tab" class="tab" aria-selected={discard === 'fragments'} onClick={() => setDiscard('fragments')}>Por fragmentos ({discardValue(ctx, unit, 'fragments')})</button></div>
              <p class="small muted">Valores experimentais (base por raridade competitiva). A skin equipada volta ao seu inventário cosmético.{unit.bound ? ' A edição vinculada será destruída junto com a unidade.' : ''}</p>
              {why.length > 0 && <><p class="small warn">Unidade especial: {why.join(', ')}. Digite <b>{unit.serial}</b> para confirmar.</p><input class="input" value={typed} onInput={(e) => setTyped((e.target as HTMLInputElement).value)} aria-label="Número de emissão para confirmar" /></>}
              <div class="row"><Btn variant="ghost" onClick={() => setDiscard(null)}>Cancelar</Btn><span class="grow" /><Btn variant="danger" disabled={why.length > 0 && typed !== String(unit.serial)} onClick={doDiscard}>Descartar por {discard === 'credits' ? `${fmt(discardValue(ctx, unit, 'credits'))} créditos` : `${discardValue(ctx, unit, 'fragments')} fragmentos`}</Btn></div>
            </div>)}
        </div>
      </div>
    </Modal>
  );
}
