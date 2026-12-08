import { RIFT_ORIGINS, type RiftOriginId } from '@/config/riftborn';
import { originEmblem } from '@/config/assetCatalog';

/** Vector FALLBACK marks, used when an official emblem (assetCatalog) is missing or `vector` is requested. */
const P: Record<RiftOriginId, string> = {
  'ordem-do-eclipse': 'M50 8a42 42 0 1 0 0.1 0Zm0 14a28 28 0 1 1-0.1 0Zm8 10a20 20 0 1 0 0.1 0Z',
  'vertice': 'M50 6 92 50 50 94 8 50Zm0 18L26 50l24 26 24-26Z',
  'ferrum': 'M44 6h12l3 12 11 5 10-7 9 9-7 10 5 11 12 3v12l-12 3-5 11 7 10-9 9-10-7-11 5-3 12H44l-3-12-11-5-10 7-9-9 7-10-5-11-12-3V44l12-3 5-11-7-10 9-9 10 7 11-5ZM50 34a16 16 0 1 0 .1 0Z',
  'coroa-partida': 'M10 78 16 26l20 20 14-32 14 32 20-20 6 52Zm36-8 4-18 4 18Z',
  'instinto': 'M20 10c10 6 14 18 12 30 6-8 12-10 18-10s12 2 18 10c-2-12 2-24 12-30-2 20 2 38-6 54-6 12-14 24-24 26-10-2-18-14-24-26-8-16-4-34-6-54Z',
  'veu': 'M50 14C26 14 8 50 8 50s18 36 42 36 42-36 42-36S74 14 50 14Zm0 16a20 20 0 1 1-.1 0Zm0 10a10 10 0 1 0 .1 0Z',
  'desvio': 'M14 20h40l-12 16h44L38 90l10-34H10Z',
};
/**
 * Origin emblem. Uses the official V2 emblem from the central catalogue (provisional crop with a baked dark
 * background → `screen` blend drops the black on dark UI) at ≤ native size (never upscaled), else the vector mark.
 * `color` forces the monochrome vector (used where tinting matters, e.g. on light chips).
 */
export function RiftGlyph({ origin, size = 24, color, vector }: { origin: RiftOriginId; size?: number; color?: string; vector?: boolean }) {
  const em = !vector && !color ? originEmblem(origin) : null;
  if (em) {
    const w = Math.min(size * (em.width / em.height), em.width), h = Math.min(size, em.height);
    return <img class="rift-emblem" src={em.src} width={Math.round(w)} height={Math.round(h)} alt="" aria-hidden="true" decoding="async" loading="lazy" draggable={false} data-provisional={em.provisional ? '1' : undefined} />;
  }
  const d = P[origin]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" class="rift-glyph"><path d={d} fill={color ?? RIFT_ORIGINS[origin].primary} fill-rule="evenodd" /></svg>;
}
