/**
 * Relic opening presentation. The result was ALREADY computed and persisted by the host before this mounts:
 * animation, skip or graphics settings can never change it. No near-miss teasing, no "almost" effects, no prompts to
 * open more. Fixed reveal order (slot order). Skip / quick-open always available.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Reward } from '@/economy/types.ts';
import type { OpenResult } from '@/economy/inventory.ts';
import { useFx } from '@/state/fx';
import { audio } from '@/audio/engine';
import { Btn } from '@/ui/common';
import { Icon } from '@/art/icons';
import { AssetImg, UnitCard, IvBadge } from './ui';
import { econ } from './host';
import { RARITY_PT, charOfEcon, cosmeticLabel, skinName } from './view';
import { revealFx, openingHighlights, type FxMode, type RevealContext } from './revealFx';

const STAGES = ['apresentacao', 'aproximacao', 'inscricoes', 'selos', 'abertura', 'particulas', 'recompensas', 'resumo'] as const;
type Stage = typeof STAGES[number];
const BASE_MS: Record<Stage, number> = { apresentacao: 900, aproximacao: 800, inscricoes: 900, selos: 800, abertura: 700, particulas: 600, recompensas: 0, resumo: 0 };

/** Serial of a numbered edition attached to the revealed item (read from the persisted item, never invented). */
function serialOf(r: Reward): RevealContext['serial'] {
  const s = econ();
  if (r.t === 'unit') { const u = s.units[r.unitId]; return u?.bound?.serial ? { n: u.bound.serial } : undefined; }
  if (r.t === 'skin' || r.t === 'cosmetic' || r.t === 'skinFragment') { const it = s.cosmetics[r.itemId]; return it?.editionSerial ? { n: it.editionSerial } : undefined; }
  return undefined;
}

/** Visual layer for one reveal. Pure decoration (aria-hidden): every effect maps to a real property of the reward. */
function FxLayer({ tags, particles, serial }: { tags: string[]; particles: number; serial?: RevealContext['serial'] }) {
  const has = (t: string) => tags.includes(t);
  return (
    <div class="rfx" aria-hidden="true">
      <span class="rfx__glow" />
      {has('rar-raro') && <><span class="rfx__wave" /><span class="rfx__wave w2" /></>}
      {(has('rar-epico')) && <span class="rfx__rays" />}
      {has('rar-lendario') && <><span class="rfx__beam" /><span class="rfx__beam b2" /><span class="rfx__beam b3" /></>}
      {has('rar-mitico') && <><span class="rfx__dark" /><span class="rfx__rift" /></>}
      {has('zed') && <><span class="rfx__eclipse" /><span class="rfx__shadows" /></>}
      {has('perfect') && <><span class="rfx__prism" /><span class="rfx__symbol">◆</span></>}
      {has('zero') && <span class="rfx__negative" />}
      {has('skin') && <span class="rfx__transform" />}
      {serial && <span class="rfx__serial">nº {serial.n}{serial.of ? `/${serial.of}` : ''}</span>}
      {Array.from({ length: particles }, (_, i) => <i key={i} class="rfx__p" style={`--a:${(i * 137.5) % 360}deg;--d:${(i % 7) * 60}ms;--r:${40 + (i * 29) % 60}%`} />)}
    </div>
  );
}

function RewardTile({ r, big }: { r: Reward; big?: boolean }) {
  const s = econ();
  if (r.t === 'unit') {
    const u = s.units[r.unitId];
    return (
      <div class={`rw rw--unit r-${r.rarity} ${r.perfect ? 'rw--perfect' : ''} ${r.rarity === 'mitico' ? 'rw--mythic' : ''} ${big ? 'rw--big' : ''}`}>
        <div class="rw__card">{u && <UnitCard unit={u} variant={big ? 'inspect' : 'compact'} />}</div>
        <div class="rw__meta"><b>{charOfEcon(r.characterId).name}</b><span class={`rbadge r-${r.rarity}`}>{RARITY_PT[r.rarity]}</span><IvBadge pct={r.ivPct} perfect={r.perfect} zero={r.zero} /></div>
        {big && u && <div class="rw__iv" aria-label="Avaliação de IV">
          {([['Força', u.iv.forca], ['Impacto', u.iv.impacto], ['Técnica', u.iv.tecnica]] as const).map(([k, v], i) => <div key={k} class="ivrow"><span>{k}</span><div class="ivbar"><i style={`--v:${(v / 15) * 100}%;animation-delay:${200 + i * 260}ms`} /></div><b class="num">{v}/15</b></div>)}
        </div>}
      </div>
    );
  }
  const label = r.t === 'credits' ? `${r.amount} créditos` : r.t === 'charFragments' ? `${r.amount} fragmentos · ${charOfEcon(r.characterId).name}` : r.t === 'essence' ? `${r.amount} essência cosmética`
    : r.t === 'relicFragments' ? `${r.amount} fragmento de Relicário Eclipse` : r.t === 'skin' ? `Skin permanente · ${skinName(r.defId)}` : r.t === 'skinFragment' ? `Fragmento de skin · ${skinName(r.defId)}` : cosmeticLabel(s.cosmetics[r.itemId]);
  const icon = r.t === 'credits' ? 'coin' : r.t === 'essence' ? 'sparkle' : r.t === 'skin' ? 'star' : r.t === 'relicFragments' ? 'relic' : 'stack';
  return <div class={`rw rw--item rw--${r.t} ${big ? 'rw--big' : ''}`}><span class="rw__icon"><Icon name={icon} size={big ? 40 : 24} /></span><b>{label}</b></div>;
}

export function Opening({ result, quick, onClose }: { result: OpenResult; quick: boolean; onClose: () => void }) {
  const fx = useFx();
  const eclipse = result.tier === 'eclipse';
  const scale = fx.reduced ? 0.25 : eclipse ? 1.4 : 1;
  const [stage, setStage] = useState<Stage>(quick ? 'resumo' : 'apresentacao');
  const [idx, setIdx] = useState(0);
  const rewards = result.rewards;
  const assetId = result.kind === 'cosmetico' ? `relic.cosmetico.${result.tier}` : `relic.${result.tier}`;
  const special = useMemo(() => rewards.some((r) => r.t === 'unit' && (r.rarity === 'mitico' || r.perfect)), [rewards]);
  const hl = useMemo(() => openingHighlights(rewards), [rewards]);
  // graphics: reduced motion or low quality ⇒ reduced effects (same result, lighter presentation)
  const mode: FxMode = fx.reduced || fx.level === 'low' ? 'reduced' : 'full';

  useEffect(() => {
    if (stage === 'recompensas' || stage === 'resumo') return;
    const sfx: Partial<Record<Stage, string>> = { aproximacao: 'whoosh', selos: 'impact', abertura: 'enter' };
    if (sfx[stage]) audio.sfx(sfx[stage] as 'whoosh');
    const t = setTimeout(() => setStage(STAGES[STAGES.indexOf(stage) + 1]), BASE_MS[stage] * scale);
    return () => clearTimeout(t);
  }, [stage]);
  const curFx = useMemo(() => rewards[idx] ? revealFx(rewards[idx], { serial: serialOf(rewards[idx]) }, mode) : null, [idx, mode]);
  useEffect(() => {
    if (stage !== 'recompensas' || !curFx) return;
    const timers = curFx.sfx.map((n, i) => setTimeout(() => audio.sfx(n as 'coin'), i === 0 ? 0 : 250 + i * 900));
    return () => timers.forEach(clearTimeout);
  }, [stage, idx]);

  const next = () => { if (idx + 1 < rewards.length) setIdx(idx + 1); else setStage('resumo'); };
  const cur = rewards[idx];
  const curSpecial = cur?.t === 'unit' && (cur.rarity === 'mitico' || cur.perfect);

  return (
    <div class={`opening ${eclipse ? 'opening--eclipse' : ''} op-${stage} ${fx.reduced ? 'is-reduced' : ''} ${mode === 'reduced' ? 'is-lowfx' : ''} ${curSpecial && stage === 'recompensas' ? 'opening--special' : ''}`} data-mode={mode} role="dialog" aria-modal="true" aria-label="Abertura de relicário">
      <div class="opening__bg" aria-hidden="true"><span class="opening__beam" /><span class="opening__beam b2" /><span class="opening__dust" />{eclipse && <><span class="eclipse-disc" /><span class="shadows" /></>}</div>
      <div class="opening__top"><span class="eyebrow">{result.kind === 'cosmetico' ? 'Relicário Cosmético' : 'Relicário de Recrutamento'} · {result.tier} · tabela {result.tableVersion}</span>
        {stage !== 'resumo' && <Btn size="sm" variant="ghost" onClick={() => setStage('resumo')} sfx="none">Pular</Btn>}</div>
      {STAGES.indexOf(stage) < STAGES.indexOf('recompensas') && (
        <div class="opening__relic" aria-live="polite">
          <div class="opening__relicArt"><AssetImg id={assetId} alt="Relicário" /><span class="seal s1" /><span class="seal s2" /><span class="seal s3" /><span class="runes" /></div>
          <p class="opening__caption">{{ apresentacao: 'O relicário repousa no pedestal.', aproximacao: 'Você se aproxima.', inscricoes: eclipse ? 'As inscrições da Ordem despertam.' : 'As inscrições despertam.', selos: 'Os selos se rompem.', abertura: 'O relicário se abre.', particulas: '…' }[stage as 'apresentacao']}</p>
        </div>)}
      {stage === 'recompensas' && cur && (
        <div class={`opening__reveal ${curFx ? curFx.tags.map((t) => `fx-${t}`).join(' ') : ''} fx-mode-${mode}`} key={idx} data-fx={curFx?.tags.join(' ')} style={`--fx-ms:${curFx?.durationMs ?? 0}ms`}>
          {curFx && <FxLayer tags={curFx.tags} particles={curFx.particles} serial={serialOf(cur)} />}
          <span class="small muted">{idx + 1} de {rewards.length}</span>
          {curFx && curFx.headlines.length > 0 && <div class="special-banner" role="status">{curFx.headlines.map((h, i) => <span key={h} class="special-banner__line" style={`--i:${i}`}>{h}</span>)}</div>}
          <RewardTile r={cur} big />
          <div class="row"><Btn onClick={next} icon="chevron">{idx + 1 < rewards.length ? 'Próxima' : 'Resumo'}</Btn></div>
        </div>)}
      {stage === 'resumo' && (
        <div class="opening__summary">
          <h2 class="display">Resumo</h2>
          {special && <p class="small">Esta abertura contém {hl.mythic} mítico(s) e {hl.perfect} perfeito(s).</p>}
          {(hl.isNew > 0 || hl.zero > 0 || hl.skins > 0) && <p class="small">{[hl.isNew ? `${hl.isNew} novo(s) recrutamento(s)` : '', hl.zero ? `${hl.zero} unidade(s) com IV 0%` : '', hl.skins ? `${hl.skins} skin(s) permanente(s)` : ''].filter(Boolean).join(' · ')}.</p>}
          <div class="summary-grid">{rewards.map((r, i) => <div key={i} class={revealFx(r, { serial: serialOf(r) }, 'quick').tags.map((t) => `fx-${t}`).join(' ')}><RewardTile r={r} /></div>)}</div>
          <p class="small muted">Resultado calculado e registrado antes da animação. Registro: {result.relicId}{result.replayed ? ' (recuperado após reconexão — nada foi concedido em dobro)' : ''}.</p>
          <Btn onClick={onClose} icon="check">Concluir</Btn>
        </div>)}
    </div>
  );
}

/**
 * DEV LAB ONLY: preview of the reveal effects for a chosen combination. Grants nothing, reads no economy state and is
 * labelled as a preview — it is not an opening and cannot be mistaken for a reward.
 */
export function RevealPreview() {
  const fx = useFx();
  const [rarity, setRarity] = useState<'comum' | 'incomum' | 'raro' | 'epico' | 'lendario' | 'mitico'>('mitico');
  const [zed, setZed] = useState(true); const [perfect, setPerfect] = useState(false); const [zero, setZero] = useState(false);
  const [isNew, setNew] = useState(true); const [serial, setSerial] = useState(false); const [skin, setSkin] = useState(false); const [mode, setMode] = useState<FxMode>('full');
  const [k, setK] = useState(0);
  const r: Reward = skin ? { t: 'skin', itemId: 'preview', defId: 'preview' } : { t: 'unit', unitId: 'preview', characterId: zed ? 'zed' : 'preview', rarity, perfect, zero, ivPct: perfect ? 100 : zero ? 0 : 50, isNew };
  const f = revealFx(r, serial ? { serial: { n: 7, of: 100 } } : {}, mode);
  const chk = (label: string, v: boolean, set: (b: boolean) => void) => <label class="small" style="display:inline-flex;gap:6px;align-items:center;margin-right:12px"><input type="checkbox" checked={v} onChange={(e) => set((e.target as HTMLInputElement).checked)} />{label}</label>;
  return (
    <section class="panel panel--glass"><h2 class="panel__title">Prévia dos efeitos de revelação</h2>
      <p class="small muted">Laboratório: <b>nenhuma recompensa é gerada ou exibida como ganha</b>. No jogo, os efeitos vêm só da recompensa já registrada pelo host.</p>
      <div class="filterbar">
        <select class="select" value={rarity} onChange={(e) => setRarity((e.target as HTMLSelectElement).value as 'mitico')} aria-label="Raridade">{(['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'] as const).map((x) => <option key={x} value={x}>{RARITY_PT[x]}</option>)}</select>
        <select class="select" value={mode} onChange={(e) => setMode((e.target as HTMLSelectElement).value as FxMode)} aria-label="Modo"><option value="full">Completo</option><option value="reduced">Gráficos reduzidos</option><option value="quick">Rápido</option></select>
        <Btn size="sm" onClick={() => setK(k + 1)}>Repetir</Btn>
      </div>
      <div>{chk('Zed (exclusivo)', zed, setZed)}{chk('IV 100%', perfect, setPerfect)}{chk('IV 0%', zero, setZero)}{chk('Inédito', isNew, setNew)}{chk('Edição numerada', serial, setSerial)}{chk('Skin permanente', skin, setSkin)}</div>
      <div class={`opening reveal-preview ${mode === 'reduced' || fx.reduced ? 'is-lowfx' : ''}`} style="position:relative;inset:auto;z-index:auto;min-height:440px;border-radius:12px;overflow:hidden" data-preview="1">
        <div class={`opening__reveal ${f.tags.map((t) => `fx-${t}`).join(' ')}`} key={`${k}-${f.tags.join('.')}-${mode}`} data-fx={f.tags.join(' ')} style={`--fx-ms:${f.durationMs}ms`}>
          <FxLayer tags={f.tags} particles={f.particles} serial={serial ? { n: 7, of: 100 } : undefined} />
          <span class="eyebrow">PRÉVIA — não é uma recompensa</span>
          {f.headlines.length > 0 && <div class="special-banner">{f.headlines.map((h, i) => <span key={h} class="special-banner__line" style={`--i:${i}`}>{h}</span>)}</div>}
          <div class={`rw ${r.t === 'unit' ? 'rw--unit' : 'rw--item rw--skin'}`}><div class="rw__card" style="width:180px;aspect-ratio:5/7;display:grid;place-items:center;border:1px dashed rgba(255,255,255,.35);border-radius:10px;background:rgba(0,0,0,.35)">Carta de exemplo</div><div class="rw__meta"><b>{r.t === 'unit' ? (zed ? 'Zed' : 'Personagem') : 'Skin'}</b></div></div>
          <p class="small muted">Tags: {f.tags.join(', ')} · duração sugerida {f.durationMs} ms · partículas {f.particles} · sons: {f.sfx.join(', ')}</p>
        </div>
      </div>
    </section>
  );
}
