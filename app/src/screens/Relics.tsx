import { useMemo, useState } from 'preact/hooks';
import { Btn, Modal, Switch } from '@/ui/common';
import { Icon } from '@/art/icons';
import { toast } from '@/ui/toast';
import { audio } from '@/audio/engine';
import { ECON_ORIGINS } from '@/economy/catalog.ts';
import { regionAvailability } from '@/economy/tables.ts';
import { buyRelic, grantRelic, openRelic, craftEclipseRelic, type OpenResult } from '@/economy/inventory.ts';
import { RELIC_TIERS, type RelicTier, type RelicItem, type AcqSource } from '@/economy/types.ts';
import { ctx, ME, run, newOpKey, myBalance } from '@/econ-client/host';
import { useEcon } from '@/econ-client/useEcon';
import { AssetImg, OddsModal, DemoBanner, RegionNote } from '@/econ-client/ui';
import { Opening } from '@/econ-client/Opening';
import { fmt, originName } from '@/econ-client/view';

type Featured = { kind: 'recrutamento'; tier: RelicTier } | { kind: 'cosmetico'; tier: 'comum' | 'raro' | 'epico' };
const SOURCES: Record<string, string[]> = {
  comum: ['Missões diárias', 'Baú de vitórias (PvP/PvE)', 'Compra com créditos'],
  raro: ['Missão semanal', 'Campanha', 'Compra com créditos'],
  epico: ['Chefões (PvE)', 'Eventos', 'Compra com créditos'],
  lendario: ['Conquistas maiores', 'Progressão da organização', 'Compra com créditos'],
  eclipse: ['Grandes conquistas', 'Eventos especiais', 'Chance mínima após batalhas elegíveis', '10 fragmentos de Relicário Eclipse', 'Nunca vendido'],
};
const DEMO_SOURCES: { label: string; kind: 'recrutamento' | 'cosmetico'; tier: string; source: AcqSource }[] = [
  { label: 'Concluir missão diária', kind: 'recrutamento', tier: 'comum', source: 'missao' },
  { label: 'Derrotar chefão', kind: 'recrutamento', tier: 'epico', source: 'chefao' },
  { label: 'Conquista maior', kind: 'recrutamento', tier: 'lendario', source: 'conquista' },
  { label: 'Evento especial (Eclipse)', kind: 'recrutamento', tier: 'eclipse', source: 'evento' },
  { label: 'Objetivo cosmético', kind: 'cosmetico', tier: 'raro', source: 'missao' },
];

export default function Relics() {
  const s = useEcon();
  const [feat, setFeat] = useState<Featured>({ kind: 'recrutamento', tier: 'raro' });
  const [region, setRegion] = useState('');
  const [odds, setOdds] = useState(false);
  const [buy, setBuy] = useState(false);
  const [quick, setQuick] = useState(false);
  const [opening, setOpening] = useState<OpenResult | null>(null);
  const [buyKey, setBuyKey] = useState(() => newOpKey('buy'));

  const mine = useMemo(() => Object.values(s.relics).filter((r) => r.owner === ME && !r.opened), [s.relics]);
  const groups = useMemo(() => {
    const m = new Map<string, RelicItem[]>();
    for (const r of mine) { const k = `${r.kind}|${r.tier}|${r.region ?? ''}`; m.set(k, [...(m.get(k) ?? []), r]); }
    return [...m.entries()];
  }, [mine]);
  const ownedFeat = mine.filter((r) => r.kind === feat.kind && r.tier === feat.tier);
  const cfgR = feat.kind === 'recrutamento' ? ctx.cfg.relics[feat.tier] : null;
  const cfgC = feat.kind === 'cosmetico' ? ctx.cfg.cosmeticRelics[feat.tier] : null;
  const price = cfgR?.priceCredits ?? null;
  const credits = myBalance('credits'); const eclipseFrags = myBalance('relicFrag:eclipse');
  const assetId = feat.kind === 'cosmetico' ? `relic.cosmetico.${feat.tier}` : `relic.${feat.tier}`;
  const label = cfgR?.label ?? `Relicário Cosmético ${feat.tier}`;

  const open = (r: RelicItem) => {
    const key = newOpKey('open');
    const res = run((st) => openRelic(st, ctx, key, ME, r.id));
    if (!res.ok) { toast(res.message); return; }
    audio.sfx('select'); setOpening(res.value);
  };
  const doBuy = () => {
    const res = run((st) => buyRelic(st, ctx, buyKey, ME, (feat as { tier: RelicTier }).tier, region || undefined));
    if (!res.ok) { toast(res.message); return; }
    toast(`${label} adicionado ao inventário.`); audio.sfx('coin'); setBuy(false); setBuyKey(newOpKey('buy'));
  };

  return (
    <div class="screen screen--bleed chamber-screen">
      <section class={`chamber chamber--${feat.kind === 'cosmetico' ? 'cos' : feat.tier}`} aria-label="Câmara dos Relicários">
        <div class="chamber__layers" aria-hidden="true"><AssetImg id="scene.camara" alt="" class="chamber__scene" decorative /><span class="chamber__vault" /><span class="beam b1" /><span class="beam b2" /><span class="beam b3" /><span class="dust" /></div>
        <header class="chamber__head"><div class="eyebrow">Sede · Subsolo</div><h1 class="display">Câmara dos <em>Relicários</em></h1></header>
        <div class="chamber__pedestals" role="listbox" aria-label="Relicários">
          {RELIC_TIERS.map((t) => { const n = mine.filter((r) => r.kind === 'recrutamento' && r.tier === t).length; const on = feat.kind === 'recrutamento' && feat.tier === t; return (
            <button key={t} role="option" aria-selected={on} class={`pedestal pedestal--${t} ${on ? 'is-on' : ''}`} onClick={() => { audio.sfx('select'); setFeat({ kind: 'recrutamento', tier: t }); setRegion(''); }}>
              <span class="pedestal__relic"><AssetImg id={`relic.${t}`} alt="" /></span><span class="pedestal__stone" /><span class="pedestal__name">{ctx.cfg.relics[t].label.replace('Relicário ', '')}</span>{n > 0 && <span class="pedestal__count">{n}</span>}
            </button>); })}
          {(['comum', 'raro', 'epico'] as const).map((t) => { const n = mine.filter((r) => r.kind === 'cosmetico' && r.tier === t).length; const on = feat.kind === 'cosmetico' && feat.tier === t; return (
            <button key={`c${t}`} role="option" aria-selected={on} class={`pedestal pedestal--cos ${on ? 'is-on' : ''}`} onClick={() => { audio.sfx('select'); setFeat({ kind: 'cosmetico', tier: t }); }}>
              <span class="pedestal__relic"><AssetImg id={`relic.cosmetico.${t}`} alt="" /></span><span class="pedestal__stone" /><span class="pedestal__name">Cosmético {t}</span>{n > 0 && <span class="pedestal__count">{n}</span>}
            </button>); })}
        </div>
        <div class="chamber__featured"><AssetImg id={assetId} alt={label} /></div>
      </section>

      <div class="chamber__body">
        <section class="panel panel--glass chamber__info">
          <div class="eyebrow">{feat.kind === 'cosmetico' ? 'Categoria cosmética (separada)' : 'Recrutamento'}</div>
          <h2 class="display">{label}</h2>
          {cfgR && <p>Contém <b>{cfgR.total}</b> recompensas: <b>{cfgR.characters} personagem(ns) completo(s)</b> garantido(s) + {cfgR.items} item(ns). Sem chaves: abra na hora ou guarde.</p>}
          {cfgC && <p>Contém <b>{cfgC.total}</b> recompensas cosméticas (fragmentos de skin, essência, skins permanentes — mais raras —, acabamentos, molduras, emblemas, efeitos, fragmentos e personagens).</p>}
          <dl class="kv"><dt>No inventário</dt><dd class="num">{ownedFeat.length}</dd><dt>Tabela</dt><dd>{ctx.cfg.version} <span class="tag">experimental</span></dd></dl>
          {feat.kind === 'recrutamento' && <><h3 class="panel__title">Como obter</h3><ul class="small">{SOURCES[feat.tier].map((x) => <li key={x}>{x}</li>)}</ul></>}
          {feat.kind === 'recrutamento' && feat.tier !== 'eclipse' && (
            <label class="field"><span class="label">Versão regional (aquisição direcionada — favorece a origem, não exclui outras)</span>
              <select class="select" value={region} onChange={(e) => setRegion((e.target as HTMLSelectElement).value)}>
                <option value="">Geral</option>{ECON_ORIGINS.map((o) => <option key={o.id} value={o.id} disabled={!regionAvailability(ctx.cat, o.id).ok}>{o.name}{o.status === 'candidata' ? ' (candidata)' : ''}{!regionAvailability(ctx.cat, o.id).ok ? ' — sem personagens lançados' : ''}</option>)}
              </select>{region && <RegionNote region={region} />}</label>)}
          <div class="row row--wrap">
            {ownedFeat.length > 0 && <Btn class="btn--cta" icon="relic" onClick={() => open(ownedFeat[0])}>Abrir 1</Btn>}
            {price != null && <Btn variant="secondary" icon="coin" onClick={() => setBuy(true)}>Comprar · {fmt(price)}</Btn>}
            {feat.kind === 'recrutamento' && <Btn variant="ghost" icon="info" onClick={() => setOdds(true)}>Chances</Btn>}
          </div>
          <div class="row"><Switch on={quick} onChange={setQuick} label="Abertura rápida" /><span class="small">Abertura rápida (vai direto ao resumo)</span></div>
          {feat.kind === 'recrutamento' && feat.tier === 'eclipse' && <div class="panel panel--flat"><p class="small">Fragmentos de Relicário Eclipse: <b class="num">{eclipseFrags}/{ctx.cfg.relicFragmentsToEclipse}</b></p>
            <Btn size="sm" disabled={eclipseFrags < ctx.cfg.relicFragmentsToEclipse} onClick={() => { const k = newOpKey('eclipse'); const r = run((st) => craftEclipseRelic(st, ctx, k, ME)); toast(r.ok ? 'Relicário Eclipse forjado.' : r.message); }}>Forjar com fragmentos</Btn></div>}
        </section>

        <section class="panel panel--glass">
          <h2 class="panel__title">Inventário de relicários</h2>
          {groups.length === 0 ? <p class="small muted">Nenhum relicário guardado.</p> : <ul class="relic-inv">{groups.map(([k, rs]) => { const [kind, tier, reg] = k.split('|'); return (
            <li key={k}><span class="relic-inv__art"><AssetImg id={kind === 'cosmetico' ? `relic.cosmetico.${tier}` : `relic.${tier}`} alt="" /></span>
              <div class="grow"><b>{kind === 'cosmetico' ? `Cosmético ${tier}` : ctx.cfg.relics[tier as RelicTier].label}</b>{reg && <span class="tag">{originName(reg)}</span>}<span class="small muted"> ×{rs.length} · origem: {rs[0].source}</span></div>
              <Btn size="sm" onClick={() => open(rs[0])}>Abrir</Btn></li>); })}</ul>}
          <p class="small muted">Créditos: <b class="num">{fmt(credits)}</b> · relicários de recrutamento nunca são vendidos por dinheiro real ou moeda premium.</p>
        </section>

        <section class="panel panel--glass">
          <h2 class="panel__title">Fontes simuladas <span class="demo-tag">Demo local</span></h2>
          <DemoBanner>Em produção estas recompensas são concedidas pelo servidor ao concluir a atividade. Aqui os botões simulam o evento para demonstrar o fluxo.</DemoBanner>
          <div class="row row--wrap">{DEMO_SOURCES.map((d) => <Btn key={d.label} size="sm" variant="secondary" onClick={() => { const k = newOpKey('grant'); const r = run((st) => grantRelic(st, ctx, k, ME, d.kind, d.tier as RelicTier, d.source)); toast(r.ok ? `Recebido: relicário ${d.kind === 'cosmetico' ? 'cosmético ' : ''}${d.tier}.` : r.message); }}>{d.label}</Btn>)}</div>
        </section>
      </div>

      {odds && feat.kind === 'recrutamento' && <OddsModal tier={feat.tier} region={region || undefined} onClose={() => setOdds(false)} />}
      {buy && price != null && <Modal title="Confirmar compra" onClose={() => setBuy(false)}>
        <dl class="kv"><dt>Item</dt><dd>{label}{region ? ` · ${originName(region)}` : ''}</dd><dt>Preço</dt><dd class="num">{fmt(price)} créditos</dd><dt>Saldo após</dt><dd class="num">{fmt(credits - price)}</dd></dl>
        <p class="small muted">Créditos são moeda gratuita (obtida jogando). Preço experimental, sujeito a simulação.</p>
        <div class="row"><Btn variant="ghost" onClick={() => setBuy(false)}>Cancelar</Btn><span class="grow" /><Btn class="btn--cta" disabled={credits < price} onClick={doBuy}>Confirmar</Btn></div>
      </Modal>}
      {opening && <Opening result={opening} quick={quick} onClose={() => setOpening(null)} />}
    </div>
  );
}
