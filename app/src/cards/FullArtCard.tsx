import { useState } from 'preact/hooks';
import type { RiftCandidate } from '@/assets/riftborn.generated';
import { RIFT_ORIGINS, RIFT_RARITY_TIER, riftArt, riftSrcSet, type RiftOriginId } from '@/config/riftborn';
import { RiftGlyph } from '@/art/riftGlyphs';

/**
 * Layered card for RIFTBORN Full Arts: art → grade → frame (by provisional rarity) → origin seal → stars →
 * name plate → attribute row → status ribbon. Full Arts carry no text/frames themselves (GDD §13).
 * Attributes come ONLY from the real ruleset; candidates without rules show "pendente" (never invented).
 */
export interface FullArtStats { power: number; damage: number; ivPct?: number }
export function FullArtCard({ c, size = 'md', stats, status = true, eager = false, sizes = '(max-width: 600px) 45vw, 260px' }: {
  c: RiftCandidate; size?: 'sm' | 'md' | 'lg'; stats?: FullArtStats; status?: boolean; eager?: boolean; sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const o = RIFT_ORIGINS[c.origin as RiftOriginId];
  const tier = RIFT_RARITY_TIER[c.rarity] ?? 1;
  const src = riftArt(c, 960);
  const showArt = !!src && !failed;
  const ribbon = c.release === 'aprovado' ? 'Lançamento aprovado' : 'Candidato · seleção pendente';
  return (
    <figure class={`facard facard--${size} tier-${tier}`} style={`--o:${o?.primary ?? '#888'};--oa:${o?.accent ?? '#ccc'};--od:${o?.dark ?? '#111'}`}
      aria-label={`${c.name} — ${o?.name ?? c.origin}, raridade provisória ${c.rarity}`}>
      <div class="facard__art">
        {showArt
          ? <img src={src!} srcSet={riftSrcSet(c)} sizes={sizes} alt={`Full Art de ${c.name}`} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} onError={() => setFailed(true)} width={c.art!.width} height={c.art!.height} />
          : <div class="facard__fallback" role="img" aria-label={`Arte de ${c.name} pendente`}><RiftGlyph origin={c.origin as RiftOriginId} size={56} /><span>{c.art && !c.art.served ? 'Arte em validação' : 'Full Art pendente'}</span></div>}
      </div>
      <div class="facard__grade" aria-hidden="true" />
      <div class="facard__frame" aria-hidden="true"><i /><i /><i /><i /></div>
      <span class="facard__seal" title={o?.name}><RiftGlyph origin={c.origin as RiftOriginId} size={size === 'sm' ? 16 : 22} /></span>
      {c.stars != null && <span class="facard__stars" aria-label={`${c.stars} estrelas (provisório)`}>{'★'.repeat(c.stars)}</span>}
      <figcaption class="facard__plate">
        <b class="facard__name">{c.name}</b>
        <span class="facard__sub">{o?.name ?? c.origin} · {c.rarity} <em>(provisória)</em></span>
        {size !== 'sm' && (stats
          ? <span class="facard__stats"><span>PODER <b>{stats.power}</b></span><span>DANO <b>{stats.damage}</b></span>{stats.ivPct != null && <span>IV <b>{stats.ivPct}%</b></span>}</span>
          : <span class="facard__stats facard__stats--pending">Atributos e habilidades pendentes de aprovação</span>)}
      </figcaption>
      {status && size !== 'sm' && <span class={`facard__ribbon ${c.release === 'aprovado' ? 'is-ok' : ''}`}>{ribbon}</span>}
    </figure>
  );
}
