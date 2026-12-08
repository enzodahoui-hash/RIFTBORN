/**
 * ECONOMY LABS (dev/admin only — route exists only in DEV or VITE_ENABLE_LAB builds).
 * Everything here runs on an ISOLATED in-memory state with env 'dev'. It never touches the player's local economy and
 * `labGrant` refuses to run in env 'prod': no lab can generate items in a production economy.
 */
import { useMemo, useState } from 'preact/hooks';
import { Btn, PageHead, DemoTag } from '@/ui/common';
import { ECON_CONFIG, oddsReport, transformOdds, validateConfig } from '@/economy/tables.ts';
import { DEMO_CATALOG, RIFTBORN_CATALOG, ECON_ORIGINS, makeCatalog, scenario45 } from '@/economy/catalog.ts';
import { RevealPreview } from '@/econ-client/Opening';
import { rollRecruitRelic, rollCosmeticRelic, rollIVs, isPerfect, type Draw } from '@/economy/generate.ts';
import { runEconomySim, PROFILES, type Snapshot } from '@/economy/sim.ts';
import { createState } from '@/economy/ledger.ts';
import { registerPlayer, labGrant } from '@/economy/inventory.ts';
import { hash32 } from '@/combat/rng.ts';
import { RELIC_TIERS, COMP_RARITIES, type RelicTier, type CosmeticRelicTier } from '@/economy/types.ts';
import { ASSETS } from '@/assets/manifest';
import { RARITY_PT, pctFmt, tierName, fmt } from '@/econ-client/view';
import { patternFromSeed } from '@/cards/viewModel';

const drawFrom = (seed: number): Draw => { let n = 0; return (range) => { const lim = Math.floor(0x100000000 / range) * range; for (;;) { const x = hash32(seed, n++); if (x < lim) return x % range; } }; };
type Tab = 'recrutamento' | 'cosmetico' | 'card' | 'economia' | 'assets' | 'revelacao';

export default function EconLab() {
  const [tab, setTab] = useState<Tab>('recrutamento');
  return (
    <div class="screen econlab">
      <PageHead eyebrow="Ferramenta interna" title="Laboratórios" em="de economia" sub={`Estado isolado em memória (env 'dev'). Config ${ECON_CONFIG.version}. Problemas de validação: ${validateConfig(ECON_CONFIG).length}.`}><DemoTag>Somente desenvolvimento</DemoTag></PageHead>
      <div class="tabs" role="tablist" style="margin-bottom:16px">{([['recrutamento', 'Recruitment Lab'], ['cosmetico', 'Cosmetic Lab'], ['card', 'Card Lab · escassez'], ['economia', 'Economy Lab'], ['revelacao', 'Efeitos de revelação'], ['assets', 'Catálogo de assets']] as [Tab, string][]).map(([k, l]) => <button key={k} role="tab" class="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'recrutamento' && <RecruitLab />}{tab === 'cosmetico' && <CosmeticLab />}{tab === 'card' && <CardScarcityLab />}{tab === 'economia' && <EconomyLab />}{tab === 'assets' && <AssetsLab />}{tab === 'revelacao' && <RevealPreview />}
    </div>
  );
}

function RecruitLab() {
  const [tier, setTier] = useState<RelicTier>('raro'); const [region, setRegion] = useState(''); const [cat, setCat] = useState<'riftborn' | 'demo' | 'hip45'>('riftborn');
  const [n, setN] = useState(2000); const [seed, setSeed] = useState(42);
  const catalog = useMemo(() => cat === 'riftborn' ? RIFTBORN_CATALOG : cat === 'demo' ? DEMO_CATALOG : makeCatalog(scenario45(), 'cat-hip45'), [cat]);
  const odds = oddsReport(ECON_CONFIG, catalog, tier, region || undefined);
  const [run, setRun] = useState<null | { rar: Record<string, number>; perfect: number; units: number; items: Record<string, number> }>(null);
  const go = () => { const d = drawFrom(seed); const rar: Record<string, number> = {}; const items: Record<string, number> = {}; let perfect = 0, units = 0;
    for (let i = 0; i < n; i++) for (const x of rollRecruitRelic(d, ECON_CONFIG, catalog, tier, region || undefined)) { if (x.t === 'unit') { units++; rar[x.rarity] = (rar[x.rarity] ?? 0) + 1; if (isPerfect(x.iv)) perfect++; } else items[x.t] = (items[x.t] ?? 0) + 1; }
    setRun({ rar, perfect, units, items }); };
  return (<div class="two-col">
    <section class="panel panel--glass"><h2 class="panel__title">Tabela e chances por personagem</h2>
      <div class="filterbar"><select class="select" value={tier} onChange={(e) => setTier((e.target as HTMLSelectElement).value as RelicTier)} aria-label="Relicário">{RELIC_TIERS.map((t) => <option key={t} value={t}>{t}</option>)}</select>
        <select class="select" value={region} onChange={(e) => setRegion((e.target as HTMLSelectElement).value)} aria-label="Região"><option value="">Geral</option>{ECON_ORIGINS.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
        <select class="select" value={cat} onChange={(e) => setCat((e.target as HTMLSelectElement).value as 'demo')} aria-label="Catálogo"><option value="riftborn">RIFTBORN (10 lançados + legado)</option><option value="demo">Demo arquivado (13)</option><option value="hip45">Hipotético (45)</option></select></div>
      {odds.notes.map((x) => <p key={x} class="small">{x}</p>)}
      <table class="tbl"><thead><tr><th>Raridade</th><th class="num">Tabela</th><th class="num">Efetiva</th></tr></thead><tbody>{odds.rarity.map((r) => <tr key={r.rarity}><td>{RARITY_PT[r.rarity]}</td><td class="num">{r.tablePct}%</td><td class="num">{r.effectivePct.toFixed(3)}%</td></tr>)}</tbody></table>
      <div class="tbl-wrap" style="max-height:300px"><table class="tbl"><thead><tr><th>Personagem</th><th>Origem</th><th class="num">Por vaga</th></tr></thead><tbody>{odds.characters.sort((a, b) => b.perSlot - a.perSlot).map((c) => <tr key={c.characterId}><td>{c.name}</td><td>{c.origin}</td><td class="num">{pctFmt(c.perSlot, 4)}</td></tr>)}</tbody></table></div>
    </section>
    <section class="panel panel--glass"><h2 class="panel__title">Amostragem (mesmo código do jogo)</h2>
      <div class="row"><label class="field"><span class="label">Aberturas</span><input class="input" type="number" value={n} onInput={(e) => setN(Number((e.target as HTMLInputElement).value) || 1)} /></label><label class="field"><span class="label">Semente</span><input class="input" type="number" value={seed} onInput={(e) => setSeed(Number((e.target as HTMLInputElement).value) || 0)} /></label><Btn onClick={go}>Rodar</Btn></div>
      {run && <><table class="tbl"><thead><tr><th>Raridade</th><th class="num">Obs.</th><th class="num">Obs. %</th><th class="num">Esperado %</th></tr></thead><tbody>{COMP_RARITIES.map((r) => <tr key={r}><td>{RARITY_PT[r]}</td><td class="num">{run.rar[r] ?? 0}</td><td class="num">{(((run.rar[r] ?? 0) / run.units) * 100).toFixed(3)}%</td><td class="num">{odds.rarity.find((x) => x.rarity === r)!.effectivePct.toFixed(3)}%</td></tr>)}</tbody></table>
        <p class="small">Unidades: {run.units} · perfeitas: {run.perfect} (esperado {(run.units / 4096).toFixed(2)}) · itens: {Object.entries(run.items).map(([k, v]) => `${k} ${v}`).join(', ')}</p></>}
      <h3 class="panel__title">IVs</h3><IvSample />
    </section>
  </div>);
}
function IvSample() {
  const [res, setRes] = useState<number[] | null>(null);
  return <><Btn size="sm" variant="secondary" onClick={() => { const d = drawFrom(7); const h = new Array(46).fill(0); for (let i = 0; i < 100000; i++) { const iv = rollIVs(d, 'x'); h[iv.forca + iv.impacto + iv.tecnica]++; } setRes(h); }}>100 000 IVs (semente 7)</Btn>
    {res && <div class="ivhist ivhist--wide">{res.map((v, i) => <div key={i} class="ivhist__bar"><i style={`--h:${(v / Math.max(...res)) * 100}%`} /><span>{i}</span></div>)}</div>}
    {res && <p class="small">Soma 45 (perfeito): {res[45]} · soma 0: {res[0]} · esperado cada ≈ {(100000 / 4096).toFixed(1)}</p>}</>;
}

function CosmeticLab() {
  const [tier, setTier] = useState<CosmeticRelicTier>('raro'); const [n, setN] = useState(2000);
  const [res, setRes] = useState<Record<string, number> | null>(null);
  const to = transformOdds(ECON_CONFIG, DEMO_CATALOG);
  return (<div class="two-col">
    <section class="panel panel--glass"><h2 class="panel__title">Relicário cosmético — amostragem</h2>
      <div class="row"><select class="select" value={tier} onChange={(e) => setTier((e.target as HTMLSelectElement).value as CosmeticRelicTier)} aria-label="Tier">{(['comum', 'raro', 'epico'] as const).map((t) => <option key={t}>{t}</option>)}</select><input class="input" type="number" value={n} onInput={(e) => setN(Number((e.target as HTMLInputElement).value) || 1)} aria-label="Aberturas" />
        <Btn onClick={() => { const d = drawFrom(99); const r: Record<string, number> = {}; for (let i = 0; i < n; i++) for (const x of rollCosmeticRelic(d, ECON_CONFIG, DEMO_CATALOG, tier)) r[x.t === 'cosmetic' ? x.kind : x.t] = (r[x.t === 'cosmetic' ? x.kind : x.t] ?? 0) + 1; setRes(r); }}>Rodar</Btn></div>
      {res && <table class="tbl"><tbody>{Object.entries(res).sort((a, b) => b[1] - a[1]).map(([k, v]) => <tr key={k}><td>{k}</td><td class="num">{v}</td><td class="num">{((v / (n * ECON_CONFIG.cosmeticRelics[tier].total)) * 100).toFixed(2)}%</td></tr>)}</tbody></table>}
      <h3 class="panel__title">Oficina — custos (experimentais)</h3>
      <table class="tbl"><thead><tr><th>Raridade estética</th><th class="num">Ativação</th><th class="num">Desencantar</th></tr></thead><tbody>{(['E2', 'E3', 'E4'] as const).map((t) => <tr key={t}><td>{tierName(t)}</td><td class="num">{ECON_CONFIG.workshop.activationEssence[t]}</td><td class="num">{ECON_CONFIG.workshop.disenchantEssence[t]}</td></tr>)}</tbody></table>
    </section>
    <section class="panel panel--glass"><h2 class="panel__title">Transformação 3 → 1</h2>
      <p class="small">Mínimo: {tierName(ECON_CONFIG.workshop.transform.minTier)} · duplicatas: {ECON_CONFIG.workshop.transform.duplicatePolicy} · custo extra: nenhum.</p>
      <div class="tbl-wrap" style="max-height:420px"><table class="tbl"><tbody>{to.map((x) => <tr key={x.skinId}><td>{x.skinId}</td><td>{tierName(x.tier)}</td><td class="num">{pctFmt(x.p, 3)}</td></tr>)}</tbody></table></div>
    </section>
  </div>);
}

function CardScarcityLab() {
  const [seed, setSeed] = useState(1234);
  const pat = patternFromSeed(seed);
  const prodProbe = useMemo(() => { const s = createState({ seed: 1, env: 'prod', configVersion: 'probe' }); registerPlayer(s, 'x', 'x'); try { labGrant(s, 'probe', 'x', 'credits', 1); return 'FALHOU: laboratório gerou valor em produção'; } catch (e) { return `OK — recusado (${(e as { code: string }).code})`; } }, []);
  return (<div class="two-col">
    <section class="panel panel--glass"><h2 class="panel__title">Padrões determinísticos</h2>
      <label class="field"><span class="label">Semente do padrão</span><input class="input" type="number" value={seed} onInput={(e) => setSeed(Number((e.target as HTMLInputElement).value) || 0)} /></label>
      <dl class="kv small"><dt>Ângulo</dt><dd>{pat.ang}</dd><dt>Matiz</dt><dd>{pat.hue}</dd><dt>Escala</dt><dd>{pat.scale}</dd></dl>
      <p class="small muted">Mesma semente ⇒ mesmo padrão, sempre. Padrão nunca altera atributos.</p>
      <h3 class="panel__title">Edições</h3><ul class="small">{DEMO_CATALOG.editions.map((e) => <li key={e.id}><b>{e.name}</b> — {e.kind}{e.cap ? ` · teto ${e.cap}` : ''}. {e.note}</li>)}</ul>
      <h3 class="panel__title">Acabamentos</h3><ul class="small">{DEMO_CATALOG.finishes.map((f) => <li key={f.id}>{f.name} · {f.scope} · {tierName(f.tier)} · camadas: {f.layers.join(', ') || '—'}</li>)}</ul>
    </section>
    <section class="panel panel--glass"><h2 class="panel__title">Barreira de produção</h2><p class="small">Teste ao vivo: concessão de laboratório em estado env='prod' → <b>{prodProbe}</b></p>
      <h3 class="panel__title">Skins narrativas de Zed</h3><ul class="small">{DEMO_CATALOG.skins.filter((x) => x.characterId === 'zed').map((x) => <li key={x.id}>{x.name} — {x.availability}</li>)}</ul></section>
  </div>);
}

function EconomyLab() {
  const [days, setDays] = useState(30); const [players, setPlayers] = useState(20); const [fee, setFee] = useState(0.05); const [seed, setSeed] = useState(2027);
  const [snap, setSnap] = useState<Snapshot | null>(null); const [busy, setBusy] = useState(false);
  const go = () => { setBusy(true); setTimeout(() => { const r = runEconomySim({ seed, players, days, fee, catalog: makeCatalog(scenario45(), 'cat-hip45'), checkpoints: [days] }); setSnap(r[r.length - 1]); setBusy(false); }, 30); };
  return (<section class="panel panel--glass"><h2 class="panel__title">Simulação de longo prazo (navegador — amostras pequenas)</h2>
    <p class="small muted">Para resultados de relatório use <code>node scripts/econ-sim.ts</code> (ver docs/test-report/economy). Catálogo hipotético de 45.</p>
    <div class="row row--wrap"><label class="field"><span class="label">Dias</span><select class="select" value={days} onChange={(e) => setDays(Number((e.target as HTMLSelectElement).value))}>{[7, 30, 90, 365].map((d) => <option key={d}>{d}</option>)}</select></label>
      <label class="field"><span class="label">Jogadores/perfil</span><input class="input" type="number" value={players} onInput={(e) => setPlayers(Number((e.target as HTMLInputElement).value) || 1)} /></label>
      <label class="field"><span class="label">Taxa</span><select class="select" value={fee} onChange={(e) => setFee(Number((e.target as HTMLSelectElement).value))}>{[0.02, 0.05, 0.1].map((f) => <option key={f} value={f}>{f * 100}%</option>)}</select></label>
      <label class="field"><span class="label">Semente</span><input class="input" type="number" value={seed} onInput={(e) => setSeed(Number((e.target as HTMLInputElement).value) || 0)} /></label><Btn disabled={busy} onClick={go}>{busy ? 'Rodando…' : 'Rodar'}</Btn></div>
    {snap && <><table class="tbl"><thead><tr><th>Perfil</th><th class="num">Pers./dia ativo</th><th class="num">Míticos</th><th class="num">Perfeitos</th><th class="num">Skins perm.</th><th class="num">Créditos (mediana)</th></tr></thead>
      <tbody>{PROFILES.map((p) => { const b = snap.byProfile[p.id]; return <tr key={p.id}><td>{p.label}</td><td class="num">{b.charsPerActiveDay.mean.toFixed(2)} [{b.charsPerActiveDay.ci[0].toFixed(2)}–{b.charsPerActiveDay.ci[1].toFixed(2)}]</td><td class="num">{b.metrics.mythics.mean.toFixed(2)}</td><td class="num">{b.metrics.perfects.mean.toFixed(3)}</td><td class="num">{b.metrics.permSkinsTotal.mean.toFixed(1)}</td><td class="num">{fmt(b.creditsHeld.median)}</td></tr>; })}</tbody></table>
      <p class="small">Créditos criados {fmt(snap.totals.creditsCreated)} · removidos por relicários {fmt(snap.totals.creditsRemovedRelics)} · por taxas {fmt(snap.totals.creditsRemovedFees)} · Gini {snap.gini.toFixed(3)} · n={snap.totals.players} jogadores, semente {seed}.</p></>}
  </section>);
}

function AssetsLab() {
  return (<section class="panel panel--glass"><h2 class="panel__title">Catálogo central de assets ({ASSETS.length})</h2>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>id</th><th>tipo</th><th>arquivo</th><th>dimensões</th><th>estado</th><th>camadas</th><th>animações</th></tr></thead>
      <tbody>{ASSETS.map((a) => <tr key={a.id}><td>{a.id}</td><td>{a.type}</td><td class="small">{a.file ?? `— (fallback ${a.fallback})`}</td><td class="num">{a.width}×{a.height} · {a.ratio}</td><td>{a.approval}</td><td class="small">{a.layers.join(', ')}</td><td class="small">{a.animations.join(', ')}</td></tr>)}</tbody></table></div></section>);
}
