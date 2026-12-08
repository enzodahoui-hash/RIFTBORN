import { isLegacyOrigin, type OriginId, type LegacyOriginId } from '@/domain/types';
import { RiftGlyph } from './riftGlyphs';

/** Origin symbols (100x100 box). Original geometric marks. */
const ORIGIN_PATHS: Record<LegacyOriginId, preact.JSX.Element> = {
  'sindicato': <g><path d="M50 8 L90 50 L50 92 L10 50 Z" /><path d="M34 50 H66 M50 34 V66" class="cut" /><circle cx="50" cy="50" r="7" class="cut-f" /></g>,
  'imperio': <g><path d="M12 78 L18 30 L36 52 L50 18 L64 52 L82 30 L88 78 Z" /><path d="M20 86 H80" class="stroke" /></g>,
  'submundo': <g><path d="M6 50 C26 16 74 16 94 50 C74 84 26 84 6 50 Z" /><ellipse cx="50" cy="50" rx="9" ry="20" class="cut-f" /></g>,
  'projeto-zero': <g><circle cx="50" cy="50" r="34" class="ring" /><path d="M24 76 L76 24" class="stroke" /><path d="M50 4 V18 M50 82 V96 M4 50 H18 M82 50 H96" class="stroke" /></g>,
  'selvagens': <g><path d="M20 14 C34 42 34 68 22 90 C48 70 54 40 44 12 Z" /><path d="M50 10 C64 38 64 64 52 88 C78 66 84 38 74 10 Z" /><path d="M78 20 C86 40 86 58 80 76 C94 62 96 40 90 20 Z" /></g>,
  'abismo': <g><path d="M50 50 m0 -8 a8 8 0 1 1 -8 8 a16 16 0 1 1 16 16 a26 26 0 1 1 -26 -26 a36 36 0 1 1 36 36" class="stroke thick" /></g>,
};
export function OriginSymbol({ origin, size = 24, color = 'currentColor', cut = '#0b0912' }: { origin: OriginId; size?: number; color?: string; cut?: string }) {
  // official origins: the provisional RIFTBORN glyph (vector, so it can be tinted like the legacy marks)
  if (!isLegacyOrigin(origin)) return <RiftGlyph origin={origin} size={size} color={color} vector />;
  return (
    <svg class="origin-symbol" width={size} height={size} viewBox="0 0 100 100" fill={color} aria-hidden="true" style={`--cut:${cut};`}>
      {ORIGIN_PATHS[origin]}
    </svg>
  );
}

/** Player organisation emblems (8 variants), colorable. */
export const EMBLEM_COUNT = 8;
const EMB: preact.JSX.Element[] = [
  <g><path d="M50 6 L88 20 V52 C88 74 70 88 50 96 C30 88 12 74 12 52 V20 Z" /><path d="M50 28 L60 48 H40 Z" class="cut-f" /></g>,
  <g><path d="M50 4 L61 38 H96 L68 58 L78 94 L50 72 L22 94 L32 58 L4 38 H39 Z" /></g>,
  <g><path d="M26 92 V34 L38 34 V22 H46 V34 H54 V22 H62 V34 H74 V92 Z" /><path d="M44 92 V66 H56 V92" class="cut-f" /></g>,
  <g><circle cx="50" cy="30" r="20" /><circle cx="50" cy="30" r="8" class="cut-f" /><path d="M44 48 H56 V94 H44 Z M56 70 H72 V80 H56 Z M56 84 H66 V92 H56 Z" /></g>,
  <g><path d="M50 4 C70 30 86 44 80 68 C76 86 62 94 50 94 C38 94 24 86 20 68 C14 44 32 34 50 4 Z" /><path d="M50 46 C58 58 64 64 60 76 C58 82 54 84 50 84 C46 84 42 82 40 76 C36 64 44 58 50 46 Z" class="cut-f" /></g>,
  <g><path d="M70 8 C40 8 20 28 20 52 C20 76 40 94 70 92 C50 86 40 70 40 52 C40 34 50 18 70 8 Z" /><circle cx="76" cy="30" r="6" /></g>,
  <g><path d="M42 6 H58 L62 18 L76 12 L88 24 L82 38 L94 42 V58 L82 62 L88 76 L76 88 L62 82 L58 94 H42 L38 82 L24 88 L12 76 L18 62 L6 58 V42 L18 38 L12 24 L24 12 L38 18 Z" /><circle cx="50" cy="50" r="16" class="cut-f" /></g>,
  <g><path d="M10 30 L34 18 L50 34 L66 18 L90 30 L84 62 C78 80 62 92 50 94 C38 92 22 80 16 62 Z" /><path d="M36 54 L50 62 L64 54" class="cut stroke" /></g>,
];
export function Emblem({ index, size = 48, primary = '#d9a441', secondary = '#0b0912' }: { index: number; size?: number; primary?: string; secondary?: string }) {
  return (
    <svg class="emblem" width={size} height={size} viewBox="0 0 100 100" fill={primary} aria-hidden="true" style={`--cut:${secondary};`}>
      {EMB[((index % EMBLEM_COUNT) + EMBLEM_COUNT) % EMBLEM_COUNT]}
    </svg>
  );
}

/** Procedural avatar busts (8). Placeholder illustration. */
export const AVATAR_COUNT = 8;
const SKINS = ['#f1c9a8', '#d9a07a', '#a8714c', '#7a4a30', '#f4d8c4', '#c88a62', '#e6b890', '#8a5a3a'];
const HAIR = ['#1a1220', '#6a3a1a', '#d8b050', '#c9302c', '#e8e8f0', '#2a4a8a', '#3a2418', '#7a4ff0'];
const COATS = ['#c9302c', '#2a4a8a', '#1fae96', '#d9a441', '#7a4ff0', '#37c8e8', '#4a6a2a', '#e8e8f0'];
export function Avatar({ index, size = 64 }: { index: number; size?: number }) {
  const i = ((index % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT;
  const skin = SKINS[i], hair = HAIR[(i * 3 + 1) % 8], coat = COATS[i];
  const style = i % 4;
  return (
    <svg class="avatar" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#1b1730" />
      <circle cx="50" cy="40" r="46" fill={coat} opacity=".18" />
      <path d="M8 100 C8 74 28 66 50 66 C72 66 92 74 92 100 Z" fill={coat} stroke="#0b0912" stroke-width="3" />
      <path d="M40 66 L50 82 L60 66" fill="#f4efe6" stroke="#0b0912" stroke-width="2.5" stroke-linejoin="round" />
      <rect x="43" y="52" width="14" height="16" fill={skin} stroke="#0b0912" stroke-width="2.5" />
      {style === 1 && <path d="M22 44 C16 16 40 8 52 10 C70 8 84 22 78 44 C74 30 60 24 50 24 C38 24 26 30 22 44 Z" fill={hair} stroke="#0b0912" stroke-width="2.5" />}
      {style === 2 && <path d="M26 54 C14 20 36 6 50 6 C68 6 88 22 74 54 L70 40 C60 28 40 28 30 40 Z" fill={hair} stroke="#0b0912" stroke-width="2.5" />}
      <ellipse cx="50" cy="38" rx="21" ry="24" fill={skin} stroke="#0b0912" stroke-width="3" />
      {style === 0 && <path d="M28 36 C26 14 40 10 50 10 C62 10 74 14 72 36 C66 24 58 22 50 22 C42 22 34 24 28 36 Z" fill={hair} stroke="#0b0912" stroke-width="2.5" />}
      {style === 3 && <path d="M28 40 C26 20 36 8 50 8 L56 4 L52 14 C66 14 74 24 72 40 C64 26 38 26 28 40 Z" fill={hair} stroke="#0b0912" stroke-width="2.5" />}
      <path d="M36 34 L45 36 M64 34 L55 36" stroke="#0b0912" stroke-width="3" stroke-linecap="round" />
      <circle cx="41" cy="40" r="2.6" fill="#0b0912" /><circle cx="59" cy="40" r="2.6" fill="#0b0912" />
      <path d="M43 52 q7 5 14 0" stroke="#0b0912" stroke-width="2.5" fill="none" stroke-linecap="round" />
      {i % 3 === 0 && <path d="M32 40 H68" stroke="#0b0912" stroke-width="2" />}
    </svg>
  );
}
