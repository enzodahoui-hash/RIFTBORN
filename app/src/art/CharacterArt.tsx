import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { OriginId, SkinId } from '@/domain/types';
import { useFx } from '@/state/fx';
import { CHARACTER_RENDERERS, FACE_ANCHOR, INK } from './characters';
import { Scene } from './scenes';
import { LIGHT, type LightRig } from './lighting';
import { RASTER_ART } from './rasterArt';
import { arenaByOrigin, originEmblem } from '@/config/assetCatalog';

export type ArtLayerName = 'far' | 'mid' | 'char' | 'fg';

function SkinOverlay({ skin, characterId }: { skin: SkinId; characterId: string }) {
  const a = FACE_ANCHOR[characterId] ?? { x: 150, y: 168 };
  if (skin === 'sobrevivente') return (
    <g class="skin-ov">
      <path d={`M${a.x - 34} ${a.y - 34} l26 40`} stroke="#7a2a2a" stroke-width="4" stroke-linecap="round" />
      <path d={`M${a.x - 40} ${a.y - 20} l30 -8 M${a.x - 36} ${a.y - 10} l30 -8`} stroke="#f4efe6" stroke-width="9" stroke-linecap="round" opacity=".95" />
      <path d={`M${a.x - 40} ${a.y - 20} l30 -8 M${a.x - 36} ${a.y - 10} l30 -8`} stroke={INK} stroke-width="1.5" stroke-dasharray="4 5" />
      <path d={`M${a.x + 40} ${a.y + 10} l-26 22`} stroke="#7a2a2a" stroke-width="3" stroke-linecap="round" />
      {Array.from({ length: 16 }, (_, i) => <circle cx={30 + ((i * 53) % 240)} cy={250 + ((i * 37) % 160)} r={1.5 + (i % 3)} fill="#3a3330" opacity=".55" />)}
      <path d="M40 330 l18 8 l-6 14 M236 300 l22 -6 l4 16" stroke="#3a3330" stroke-width="3" fill="none" opacity=".6" />
    </g>);
  if (skin === 'corrompida') return (
    <g class="skin-ov skin-corrupt">
      <path d={`M${a.x - 26} ${a.y - 2} q-20 20 -14 52 M${a.x - 40} ${a.y + 22} q-18 6 -26 22 M${a.x + 26} ${a.y - 2} q20 22 14 54`} stroke="#c06aff" stroke-width="3" fill="none" stroke-linecap="round" />
      <path d={`M${a.x - 26} ${a.y - 2} q-20 20 -14 52 M${a.x + 26} ${a.y - 2} q20 22 14 54`} stroke="#fff" stroke-width="1" fill="none" opacity=".8" />
      <circle cx={a.x - 26} cy={a.y - 2} r="14" fill="#c06aff" opacity=".25" /><circle cx={a.x + 26} cy={a.y - 2} r="14" fill="#c06aff" opacity=".25" />
      <path d="M0 300 h120 M180 322 h120 M40 360 h100" stroke="#c06aff" stroke-width="3" opacity=".5" class="glitch-bar" />
    </g>);
  if (skin === 'ascendida') return (
    <g class="skin-ov skin-asc">
      <ellipse cx="150" cy={a.y - 96} rx="64" ry="14" fill="none" stroke="#ffe08a" stroke-width="5" />
      <ellipse cx="150" cy={a.y - 96} rx="64" ry="14" fill="none" stroke="#fff" stroke-width="1.5" opacity=".9" />
      <ellipse cx="150" cy={a.y - 96} rx="96" ry="26" fill="none" stroke="#ffe08a" stroke-width="1.5" opacity=".5" />
      {Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * Math.PI * 2; return <path d={`M${150 + Math.cos(t) * 72} ${a.y - 96 + Math.sin(t) * 16} l${Math.cos(t) * 14} ${Math.sin(t) * 5}`} stroke="#fff6c8" stroke-width="2.5" stroke-linecap="round" />; })}
      <path d="M20 330 C60 300 110 300 150 316 C190 300 240 300 280 330" fill="none" stroke="#ffe08a" stroke-width="3" opacity=".9" />
    </g>);
  return null;
}

export interface ArtLayerProps { characterId: string; origin: OriginId; skin: SkinId; layer: ArtLayerName; u: string; class?: string }

/* Region used by masks/filters: generous, because the figure may break out of the frame (negative y). */
const RX = -80, RY = -140, RW = 460, RH = 640;

/**
 * "Painted pass" over the vector figure, driven by the origin's light rig:
 *  1. form shading  — multiply gradient (key side lit, far side + lower body fall into coloured shadow)
 *  2. key light     — soft-light bloom on the key side of the face/shoulders
 *  3. rim light     — coloured edge light on the back side + bloom halo (separates figure from background)
 * All three are clipped to the figure silhouette via a mask built from the same <use>.
 * Hidden at quality "low" (CSS), so weak devices keep the flat render.
 */
function PaintPass({ fig, u, L }: { fig: string; u: string; L: LightRig }) {
  const s = L.side;
  return (
    <g class="paint-pass">
      <defs>
        <filter id={`${u}-white`} filterUnits="userSpaceOnUse" x={RX} y={RY} width={RW} height={RH} color-interpolation-filters="sRGB">
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0" />
        </filter>
        <mask id={`${u}-sil`} maskUnits="userSpaceOnUse" x={RX} y={RY} width={RW} height={RH}>
          <use href={`#${fig}`} filter={`url(#${u}-white)`} />
        </mask>
        <linearGradient id={`${u}-form`} x1={s > 0 ? 1 : 0} y1="0" x2={s > 0 ? 0 : 1} y2=".35">
          <stop offset="0" stop-color="#fff" /><stop offset=".42" stop-color="#fff" /><stop offset="1" stop-color={L.shadow} />
        </linearGradient>
        <linearGradient id={`${u}-low`} gradientUnits="userSpaceOnUse" x1="0" y1="250" x2="0" y2="425">
          <stop offset="0" stop-color="#fff" /><stop offset="1" stop-color={L.shadow} />
        </linearGradient>
        <radialGradient id={`${u}-key`} gradientUnits="userSpaceOnUse" cx={150 + s * 70} cy="110" r="190">
          <stop offset="0" stop-color={L.key} stop-opacity=".95" /><stop offset=".55" stop-color={L.key} stop-opacity=".25" /><stop offset="1" stop-color={L.key} stop-opacity="0" />
        </radialGradient>
        <filter id={`${u}-rim`} filterUnits="userSpaceOnUse" x={RX} y={RY} width={RW} height={RH} color-interpolation-filters="sRGB">
          <feOffset in="SourceAlpha" dx={s * 4.5} dy="3.5" result="sh" />
          <feComposite in="SourceAlpha" in2="sh" operator="out" result="edge" />
          <feGaussianBlur in="edge" stdDeviation="1.4" result="eb" />
          <feComposite in="eb" in2="SourceAlpha" operator="in" result="ei" />
          <feFlood flood-color={L.rim} result="col" />
          <feComposite in="col" in2="ei" operator="in" result="rimc" />
          <feGaussianBlur in="rimc" stdDeviation="6" result="halo0" />
          <feComponentTransfer in="halo0" result="halo"><feFuncA type="linear" slope=".55" /></feComponentTransfer>
          <feMerge><feMergeNode in="halo" /><feMergeNode in="rimc" /></feMerge>
        </filter>
      </defs>
      {/* a masked group is an isolated group: the blend mode must sit on the group itself, one per pass */}
      <g class="pp-form" style="mix-blend-mode:multiply;opacity:.78" mask={`url(#${u}-sil)`}><rect x={RX} y={RY} width={RW} height={RH} fill={`url(#${u}-form)`} /></g>
      <g class="pp-low" style="mix-blend-mode:multiply;opacity:.9" mask={`url(#${u}-sil)`}><rect x={RX} y={RY} width={RW} height={RH} fill={`url(#${u}-low)`} /></g>
      <g class="pp-key" style="mix-blend-mode:soft-light;opacity:.9" mask={`url(#${u}-sil)`}><rect x={RX} y={RY} width={RW} height={RH} fill={`url(#${u}-key)`} /></g>
      <use class="pp-rim" style="mix-blend-mode:screen;opacity:.85" href={`#${fig}`} filter={`url(#${u}-rim)`} />
    </g>
  );
}

/* ---------- baking ----------
 * The painted figure (mask + rim filter + blends) is expensive to re-rasterise while cards tilt/parallax.
 * Below "ultra" it is rendered live ONCE, serialised to an SVG image and cached per character/skin/origin;
 * every later card uses the cached <img> (rasterised once by the browser, cheap to move).
 * The baked copy uses an enlarged viewBox (same centre) so frame-break overflow is not cut off. */
const bakeCache = new Map<string, string>();
const BAKE_VB = '-60 -120 420 660';
function bake(svg: SVGSVGElement, ink: string): string {
  let str = new XMLSerializer().serializeToString(svg);
  str = str.replace('viewBox="0 0 300 420"', `viewBox="${BAKE_VB}" width="420" height="660"`).replace(/stroke="#0b0912"/g, `stroke="${ink}"`);
  return URL.createObjectURL(new Blob([str], { type: 'image/svg+xml' }));
}

function CharLayer({ characterId, origin, skin, u, cls }: { characterId: string; origin: OriginId; skin: SkinId; u: string; cls?: string }) {
  const R = CHARACTER_RENDERERS[characterId];
  const L = LIGHT[origin];
  const fx = useFx();
  const mode = fx.level === 'low' ? 'flat' : fx.level === 'ultra' && fx.animate ? 'live' : 'baked';
  const key = `${characterId}|${skin}|${origin}`;
  const [url, setUrl] = useState<string | undefined>(() => bakeCache.get(key));
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    if (mode !== 'baked') return;
    const hit = bakeCache.get(key); if (hit) { if (hit !== url) setUrl(hit); return; }
    if (!ref.current) return;
    try { const made = bake(ref.current, L.ink); bakeCache.set(key, made); setUrl(made); } catch { /* keep live render */ }
  }, [mode, key]);
  if (mode === 'baked' && url) return <img class={`art-layer art-char art-baked ${cls ?? ''}`} src={url} alt="" decoding="async" draggable={false} />;
  const fig = `${u}-fig`;
  return (
    <svg ref={ref} class={`art-layer art-char ${cls ?? ''}`} viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" style={`--ink:${L.ink}`}>
      <g class="char-body">
        <g id={fig}>{R ? <R u={u} /> : null}<SkinOverlay skin={skin} characterId={characterId} /></g>
        {mode !== 'flat' && <PaintPass fig={fig} u={u} L={L} />}
      </g>
    </svg>
  );
}

/** One layer of the illustration (so layers can move independently for parallax). */
export function ArtLayer({ characterId, origin, skin, layer, u, class: cls }: ArtLayerProps) {
  const raster = RASTER_ART[characterId];
  if (raster) {
    if (raster.full) return layer === 'mid'
      ? <img class={`art-layer art-raster art-full ${cls ?? ''}`} src={raster.full.src} srcSet={raster.full.srcSet} sizes="(max-width: 600px) 60vw, 360px" style={`object-fit:cover;object-position:${raster.full.focal ?? '50% 18%'}`} alt="" loading="lazy" decoding="async" draggable={false} />
      : null;
    const src = layer === 'char' ? raster.char : layer === 'far' ? raster.bg : layer === 'fg' ? raster.fg : undefined;
    return src ? <img class={`art-layer art-raster art-${layer} ${cls ?? ''}`} src={src} alt="" loading="lazy" decoding="async" draggable={false} /> : null;
  }
  // No approved art yet: show only APPROVED assets of the character's origin (arena backdrop + origin emblem)
  // instead of an off-style vector scene. Nothing is invented; the card says the official art is pending.
  const pending = pendingArt(origin);
  if (pending) {
    if (layer === 'far') return <img class={`art-layer art-pending-bg ${cls ?? ''}`} src={pending.bg} alt="" loading="lazy" decoding="async" draggable={false} />;
    if (layer === 'mid') return <span class={`art-layer art-pending ${cls ?? ''}`} aria-hidden="true">{pending.emblem && <img src={pending.emblem} alt="" loading="lazy" decoding="async" draggable={false} />}<b>Arte oficial em produção</b></span>;
    return null;
  }
  if (layer === 'char') return <CharLayer characterId={characterId} origin={origin} skin={skin} u={u} cls={cls} />;
  return (
    <svg class={`art-layer art-${layer} ${cls ?? ''}`} viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <Scene origin={origin} layer={layer} u={u} />
    </svg>
  );
}

/** Approved origin assets used while a character has no approved art (null for legacy origins without them). */
export function pendingArt(origin: string): { bg: string; emblem?: string } | null {
  const a = arenaByOrigin(origin); if (!a) return null;
  return { bg: a.src, emblem: originEmblem(origin)?.src };
}

/** Silhouette used for undiscovered characters (collection). */
export function Silhouette({ characterId, u }: { characterId: string; u: string }) {
  const R = CHARACTER_RENDERERS[characterId];
  return (
    <svg class="art-layer silhouette" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g style="filter: brightness(0) contrast(2)">{R ? <R u={u} /> : null}</g>
    </svg>
  );
}
