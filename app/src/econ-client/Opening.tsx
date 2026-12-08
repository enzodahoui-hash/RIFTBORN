/**
 * Relic opening presentation. The result was ALREADY computed and persisted by the host before this mounts:
 * animation, skip or graphics settings can never change it. No near-miss teasing, no "almost" effects, no prompts to
 * open more. Fixed reveal order (slot order). Skip / quick-open always available.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Reward, CompRarity } from '@/economy/types.ts';
import type { OpenResult } from '@/economy/inventory.ts';
import { useFx } from '@/state/fx';
import { audio } from '@/audio/engine';
import { Btn } from '@/ui/common';
import { Icon } from '@/art/icons';
import { AssetImg, UnitCard, IvBadge } from './ui';
import { econ } from './host';
import { RARITY_PT, charOfEcon, cosmeticLabel, skinName } from './view';

const STAGES = ['apresentacao', 'aproximacao', 'inscricoes', 'selos', 'abertura', 'particulas', 'recompensas', 'resumo'] as const;
type Stage = typeof STAGES[number];
const BASE_MS: Record<Stage, number> = { apresentacao: 900, aproximacao: 800, inscricoes: 900, selos: 800, abertura: 700, particulas: 600, recompensas: 0, resumo: 0 };
const RTIER: Record<CompRarity, number> = { comum: 1, incomum: 2, raro: 3, epico: 4, lendario: 5, mitico: 6 };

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

  useEffect(() => {
    if (stage === 'recompensas' || stage === 'resumo') return;
    const sfx: Partial<Record<Stage, string>> = { aproximacao: 'whoosh', selos: 'impact', abertura: 'enter' };
    if (sfx[stage]) audio.sfx(sfx[stage] as 'whoosh');
    const t = setTimeout(() => setStage(STAGES[STAGES.indexOf(stage) + 1]), BASE_MS[stage] * scale);
    return () => clearTimeout(t);
  }, [stage]);
  useEffect(() => {
    if (stage !== 'recompensas') return;
    const r = rewards[idx];
    if (r?.t === 'unit') audio.sfx(`reveal-${RTIER[r.rarity]}` as 'reveal-1'); else audio.sfx('coin');
  }, [stage, idx]);

  const next = () => { if (idx + 1 < rewards.length) setIdx(idx + 1); else setStage('resumo'); };
  const cur = rewards[idx];
  const curSpecial = cur?.t === 'unit' && (cur.rarity === 'mitico' || cur.perfect);

  return (
    <div class={`opening ${eclipse ? 'opening--eclipse' : ''} op-${stage} ${fx.reduced ? 'is-reduced' : ''} ${curSpecial && stage === 'recompensas' ? 'opening--special' : ''}`} role="dialog" aria-modal="true" aria-label="Abertura de relicário">
      <div class="opening__bg" aria-hidden="true"><span class="opening__beam" /><span class="opening__beam b2" /><span class="opening__dust" />{eclipse && <><span class="eclipse-disc" /><span class="shadows" /></>}</div>
      <div class="opening__top"><span class="eyebrow">{result.kind === 'cosmetico' ? 'Relicário Cosmético' : 'Relicário de Recrutamento'} · {result.tier} · tabela {result.tableVersion}</span>
        {stage !== 'resumo' && <Btn size="sm" variant="ghost" onClick={() => setStage('resumo')} sfx="none">Pular</Btn>}</div>
      {STAGES.indexOf(stage) < STAGES.indexOf('recompensas') && (
        <div class="opening__relic" aria-live="polite">
          <div class="opening__relicArt"><AssetImg id={assetId} alt="Relicário" /><span class="seal s1" /><span class="seal s2" /><span class="seal s3" /><span class="runes" /></div>
          <p class="opening__caption">{{ apresentacao: 'O relicário repousa no pedestal.', aproximacao: 'Você se aproxima.', inscricoes: eclipse ? 'As inscrições da Ordem despertam.' : 'As inscrições despertam.', selos: 'Os selos se rompem.', abertura: 'O relicário se abre.', particulas: '…' }[stage as 'apresentacao']}</p>
        </div>)}
      {stage === 'recompensas' && cur && (
        <div class="opening__reveal" key={idx}>
          <span class="small muted">{idx + 1} de {rewards.length}</span>
          {curSpecial && <div class="special-banner">{cur.t === 'unit' && cur.perfect ? 'Unidade perfeita · 15/15/15' : 'Personagem mítico'}</div>}
          <RewardTile r={cur} big />
          <div class="row"><Btn onClick={next} icon="chevron">{idx + 1 < rewards.length ? 'Próxima' : 'Resumo'}</Btn></div>
        </div>)}
      {stage === 'resumo' && (
        <div class="opening__summary">
          <h2 class="display">Resumo</h2>
          {special && <p class="small">Esta abertura contém {rewards.filter((r) => r.t === 'unit' && r.rarity === 'mitico').length} mítico(s) e {rewards.filter((r) => r.t === 'unit' && r.perfect).length} perfeito(s).</p>}
          <div class="summary-grid">{rewards.map((r, i) => <RewardTile key={i} r={r} />)}</div>
          <p class="small muted">Resultado calculado e registrado antes da animação. Registro: {result.relicId}{result.replayed ? ' (recuperado após reconexão — nada foi concedido em dobro)' : ''}.</p>
          <Btn onClick={onClose} icon="check">Concluir</Btn>
        </div>)}
    </div>
  );
}
