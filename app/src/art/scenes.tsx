import type { OriginId } from '@/domain/types';
import { mulberry32 } from '@/lib/rng';
import { LIGHT } from './lighting';

/** PLACEHOLDER procedural scenes, one per origin. Layers: far / mid / fg. Box 300x420. */
export type SceneLayer = 'far' | 'mid' | 'fg';

const stars = (seed: number, n: number, y0 = 0, y1 = 200, c = '#fff') => {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => <circle cx={r() * 300} cy={y0 + r() * (y1 - y0)} r={0.6 + r() * 1.4} fill={c} opacity={0.4 + r() * 0.6} />);
};

function Sindicato({ layer, u }: { layer: SceneLayer; u: string }) {
  const r = mulberry32(7);
  if (layer === 'far') return (<g>
    <defs><linearGradient id={`${u}-sk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0710" /><stop offset=".55" stop-color="#7a1a2a" /><stop offset="1" stop-color="#e2674a" /></linearGradient></defs>
    <rect x="-20" y="-40" width="340" height="500" fill={`url(#${u}-sk)`} />
    <circle cx="220" cy="130" r="46" fill="#ffc78a" opacity=".85" /><circle cx="220" cy="130" r="80" fill="#ff8a5a" opacity=".18" />
    {Array.from({ length: 9 }, (_, i) => <rect x={-10 + i * 36} y={170 + r() * 50} width={30 + r() * 12} height={260} fill="#2a0a16" opacity=".9" />)}
  </g>);
  if (layer === 'mid') return (<g>
    {Array.from({ length: 7 }, (_, i) => { const x = i * 46 - 10, h = 120 + r() * 120; return (<g><rect x={x} y={420 - h} width="44" height={h} fill="#14060e" />{Array.from({ length: 14 }, (_, k) => <rect class={k % 4 === 0 ? 'win-flicker' : ''} x={x + 6 + (k % 3) * 12} y={420 - h + 10 + Math.floor(k / 3) * 22} width="7" height="10" fill={r() > 0.4 ? '#ffc86a' : '#3a1a2a'} opacity=".9" />)}</g>); })}
    <g class="neon-sign"><rect x="196" y="190" width="70" height="26" rx="4" fill="none" stroke="#ff4a5a" stroke-width="3" /><path d="M206 203 h50" stroke="#ff4a5a" stroke-width="3" /><rect x="196" y="190" width="70" height="26" rx="4" fill="#ff4a5a" opacity=".12" /></g>
  </g>);
  return (<g class="rain" opacity=".5">{Array.from({ length: 26 }, () => { const x = r() * 320 - 10, y = r() * 420; return <line x1={x} y1={y} x2={x - 6} y2={y + 26} stroke="#ffd0c0" stroke-width="1.2" />; })}</g>);
}

function Imperio({ layer, u }: { layer: SceneLayer; u: string }) {
  if (layer === 'far') return (<g>
    <defs><linearGradient id={`${u}-sk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d2a" /><stop offset=".6" stop-color="#1f3b94" /><stop offset="1" stop-color="#f0c060" /></linearGradient><radialGradient id={`${u}-sun`}><stop offset="0" stop-color="#fff0b0" /><stop offset="1" stop-color="#f0c060" stop-opacity="0" /></radialGradient></defs>
    <rect x="-20" y="-40" width="340" height="500" fill={`url(#${u}-sk)`} /><circle cx="150" cy="190" r="120" fill={`url(#${u}-sun)`} opacity=".7" />
    <circle cx="150" cy="190" r="48" fill="#fff0b0" opacity=".9" />{stars(3, 30, 0, 120, '#dfe8ff')}
  </g>);
  if (layer === 'mid') return (<g>
    {[-6, 56, 214, 270].map((x, i) => <g><rect x={x} y={80 + (i % 2) * 24} width="30" height="340" fill="#1a2a66" stroke="#0b1230" stroke-width="4" /><rect x={x - 6} y={72 + (i % 2) * 24} width="42" height="12" fill="#2a3c88" stroke="#0b1230" stroke-width="3" />{[0, 1, 2, 3].map(k => <path d={`M${x + 8} ${130 + k * 60} v40`} stroke="#3a50a8" stroke-width="3" />)}</g>)}
    <path d="M86 70 Q150 20 214 70" fill="none" stroke="#1a2a66" stroke-width="16" /><path d="M96 74 L110 130 L124 80 L138 130 L152 78" fill="none" stroke="#0b1230" stroke-width="3" />
    <path d="M100 100 L100 220 L128 200 L128 100 Z" fill="#c42a3a" stroke="#0b1230" stroke-width="3" opacity=".9" />
    <path d="M0 410 L300 400 L300 420 L0 420 Z" fill="#0b1230" />
  </g>);
  return (<g class="dust">{Array.from({ length: 22 }, (_, i) => <circle cx={(i * 53) % 300} cy={(i * 97) % 420} r={1.2 + (i % 3) * 0.5} fill="#ffe8a0" opacity=".5" />)}</g>);
}

function Submundo({ layer, u }: { layer: SceneLayer; u: string }) {
  const r = mulberry32(21);
  if (layer === 'far') return (<g>
    <defs><linearGradient id={`${u}-sk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#02100e" /><stop offset="1" stop-color="#0a4a40" /></linearGradient></defs>
    <rect x="-20" y="-40" width="340" height="500" fill={`url(#${u}-sk)`} />
    <circle cx="80" cy="90" r="34" fill="#bff6e8" opacity=".85" /><circle cx="80" cy="90" r="64" fill="#35e0c0" opacity=".15" />
    {Array.from({ length: 12 }, (_, i) => <rect x={i * 26 - 6} y="0" width="3" height="200" fill="#04201c" opacity=".7" />)}
  </g>);
  if (layer === 'mid') return (<g>
    <rect x="-10" y="150" width="320" height="270" fill="#06201c" />
    {Array.from({ length: 6 }, (_, row) => Array.from({ length: 8 }, (_, col) => <rect x={col * 44 + (row % 2) * 22 - 10} y={160 + row * 28} width="40" height="22" fill={r() > 0.5 ? '#0b3a32' : '#082e28'} stroke="#04140f" stroke-width="2" />))}
    <path d="M-10 120 H310 M-10 134 H310" stroke="#1d6a5a" stroke-width="8" /><circle cx="220" cy="127" r="8" fill="#35e0c0" opacity=".8" />
    <g><path d="M236 150 V210" stroke="#1d6a5a" stroke-width="4" /><path d="M214 210 H258 L276 330 H196 Z" fill="#35e0c0" opacity=".18" /><circle cx="236" cy="214" r="9" fill="#d8fff4" /></g>
  </g>);
  return (<g class="steam" opacity=".45"><path d="M20 420 q30 -60 0 -120 q40 -30 10 -90" stroke="#bff6e8" stroke-width="10" fill="none" stroke-linecap="round" opacity=".5" /><path d="M270 420 q-30 -50 4 -110" stroke="#bff6e8" stroke-width="8" fill="none" stroke-linecap="round" opacity=".5" /></g>);
}

function ProjetoZero({ layer, u }: { layer: SceneLayer; u: string }) {
  if (layer === 'far') return (<g>
    <defs><linearGradient id={`${u}-sk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f8ff" /><stop offset="1" stop-color="#37c8e8" /></linearGradient></defs>
    <rect x="-20" y="-40" width="340" height="500" fill={`url(#${u}-sk)`} />
    {Array.from({ length: 10 }, (_, i) => <path d={`M${-10 + i * 34} 0 V420`} stroke="#fff" stroke-width="2" opacity=".6" />)}{Array.from({ length: 12 }, (_, i) => <path d={`M0 ${i * 36} H300`} stroke="#fff" stroke-width="2" opacity=".5" />)}
  </g>);
  if (layer === 'mid') return (<g>
    {[24, 232].map((x, i) => <g><rect x={x} y="60" width="46" height="260" rx="22" fill="#06222c" stroke="#0b3a4a" stroke-width="5" /><rect x={x + 6} y={120 + i * 30} width="34" height={190 - i * 30} rx="17" fill="#37c8e8" opacity=".85" /><circle cx={x + 23} cy={170 + i * 20} r="5" fill="#e8f8ff" /><circle cx={x + 30} cy={230 + i * 10} r="4" fill="#e8f8ff" /></g>)}
    <path d="M60 340 H240" stroke="#06222c" stroke-width="10" /><rect x="110" y="70" width="80" height="50" rx="6" fill="#06222c" stroke="#0b3a4a" stroke-width="4" /><path d="M120 100 l16 -14 l14 10 l16 -18 l14 12" stroke="#7ae4ff" stroke-width="3" fill="none" />
    <path d="M0 410 H300" stroke="#06222c" stroke-width="20" />
  </g>);
  return (<g><rect class="scan" x="-10" y="0" width="320" height="6" fill="#7ae4ff" opacity=".55" /></g>);
}

function Selvagens({ layer, u }: { layer: SceneLayer; u: string }) {
  const r = mulberry32(55);
  if (layer === 'far') return (<g>
    <defs><linearGradient id={`${u}-sk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1204" /><stop offset=".5" stop-color="#6a4a10" /><stop offset="1" stop-color="#e8b040" /></linearGradient></defs>
    <rect x="-20" y="-40" width="340" height="500" fill={`url(#${u}-sk)`} />
    {[40, 120, 200].map(x => <path d={`M${x} 0 L${x + 60} 420 L${x + 20} 420 Z`} fill="#ffe08a" opacity=".12" />)}
    {Array.from({ length: 6 }, (_, i) => <rect x={i * 52 - 8} y="0" width={16 + r() * 10} height="420" fill="#2a1c06" opacity=".8" />)}
  </g>);
  if (layer === 'mid') return (<g>
    {[10, 90, 190, 260].map((x, i) => <g><rect x={x} y={30 + i * 12} width={26 + (i % 2) * 14} height="420" fill="#1c1404" stroke="#0e0a02" stroke-width="3" /><ellipse cx={x + 14} cy={40 + i * 12} rx="54" ry="38" fill="#4a6a22" stroke="#0e0a02" stroke-width="3" opacity=".95" /></g>)}
    <g class="fireflies">{Array.from({ length: 12 }, () => <circle cx={r() * 300} cy={80 + r() * 300} r="2.5" fill="#fff0a0" />)}</g>
  </g>);
  return (<g>{[0, 40, 80, 190, 230, 270].map((x, i) => <path d={`M${x} 430 Q${x + 10} ${360 - (i % 3) * 20} ${x + 40} 430 Z`} fill="#4a2e0a" stroke="#0e0a02" stroke-width="3" opacity=".95" />)}</g>);
}

function Abismo({ layer, u }: { layer: SceneLayer; u: string }) {
  const r = mulberry32(88);
  if (layer === 'far') return (<g>
    <defs><linearGradient id={`${u}-sk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2aa0" /><stop offset=".45" stop-color="#150a48" /><stop offset="1" stop-color="#02010a" /></linearGradient></defs>
    <rect x="-20" y="-40" width="340" height="500" fill={`url(#${u}-sk)`} />
    {[30, 110, 200].map(x => <path d={`M${x} -10 L${x + 70} 420 L${x + 10} 420 Z`} fill="#a47bff" opacity=".10" />)}
    <ellipse cx="150" cy="120" rx="70" ry="30" fill="none" stroke="#a47bff" stroke-width="3" opacity=".5" /><circle cx="150" cy="120" r="16" fill="#a47bff" opacity=".6" />
  </g>);
  if (layer === 'mid') return (<g>
    {[[20, 300], [80, 340], [230, 310], [276, 350]].map(([x, y], i) => <path d={`M${x} 430 C${x - 30} ${y} ${x + 30} ${y - 60} ${x} ${y - 140} C${x + 10} ${y - 180} ${x + 30} ${y - 190} ${x + 20} ${y - 220}`} fill="none" stroke="#1a0c52" stroke-width={22 - i * 2} stroke-linecap="round" />)}
    {Array.from({ length: 16 }, () => <circle class="bubble" cx={r() * 300} cy={200 + r() * 220} r={1.5 + r() * 3.5} fill="none" stroke="#a47bff" stroke-width="1.5" opacity=".6" />)}
  </g>);
  return (<g opacity=".4">{stars(9, 18, 0, 420, '#a47bff')}</g>);
}

/** Placeholder scenes. Official origins reuse a legacy backdrop until final scenery exists (clearly a fallback). */
const MAP: Record<OriginId, typeof Sindicato> = { sindicato: Sindicato, imperio: Imperio, submundo: Submundo, 'projeto-zero': ProjetoZero, selvagens: Selvagens, abismo: Abismo,
  'ordem-do-eclipse': Submundo, vertice: Sindicato, ferrum: ProjetoZero, 'coroa-partida': Imperio, instinto: Selvagens, veu: Abismo, desvio: Submundo };
/**
 * Shared atmosphere driven by the origin light rig (splash-art staging, placeholder):
 *  mid — backlight bloom behind the figure + light shafts from the key side (figure/ground separation)
 *  fg  — ground fog, out-of-focus bokeh and dark corner occluders (depth of field)
 */
function Atmos({ origin, layer, u }: { origin: OriginId; layer: SceneLayer; u: string }) {
  const L = LIGHT[origin]; const s = L.side;
  if (layer === 'mid') return (<g class="atmos">
    <defs>
      <radialGradient id={`${u}-bl`} gradientUnits="userSpaceOnUse" cx={150 - s * 26} cy="150" r="190">
        <stop offset="0" stop-color={L.back} stop-opacity=".85" /><stop offset=".35" stop-color={L.back} stop-opacity=".38" /><stop offset="1" stop-color={L.back} stop-opacity="0" />
      </radialGradient>
      <linearGradient id={`${u}-shaft`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color={L.key} stop-opacity=".42" /><stop offset="1" stop-color={L.key} stop-opacity="0" /></linearGradient>
    </defs>
    <g class="shafts" style="mix-blend-mode:screen">
      {[0, 1, 2, 3].map(i => { const x0 = 150 + s * (150 - i * 34); return <path d={`M${x0} -40 L${x0 + s * 18} -40 L${150 - s * (40 + i * 38)} 460 L${150 - s * (10 + i * 38)} 460 Z`} fill={`url(#${u}-shaft)`} opacity={0.75 - i * 0.14} />; })}
    </g>
    <rect x="-20" y="-40" width="340" height="500" fill={`url(#${u}-bl)`} style="mix-blend-mode:screen" />
  </g>);
  if (layer === 'fg') { const r = mulberry32(origin.length * 31); return (<g class="atmos">
    <defs>
      <linearGradient id={`${u}-fog`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color={L.fog} stop-opacity="0" /><stop offset=".55" stop-color={L.fog} stop-opacity=".45" /><stop offset="1" stop-color={L.fog} stop-opacity=".9" /></linearGradient>
      <filter id={`${u}-bk`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.6" /></filter>
      <filter id={`${u}-oc`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7" /></filter>
    </defs>
    <rect x="-20" y="300" width="340" height="140" fill={`url(#${u}-fog)`} />
    <g filter={`url(#${u}-bk)`} style="mix-blend-mode:screen">
      {Array.from({ length: 9 }, (_, i) => { const left = i % 2 === 0; const x = left ? r() * 60 - 10 : 250 + r() * 60; return <circle cx={x} cy={40 + r() * 320} r={4 + r() * 9} fill={i % 3 ? L.rim : L.key} opacity={0.25 + r() * 0.35} />; })}
    </g>
    <g filter={`url(#${u}-oc)`} fill={L.shadow}>
      <path d="M-30 470 C-20 380 20 350 60 380 C40 410 30 440 40 470 Z" opacity=".9" />
      <path d="M330 470 C320 400 290 370 250 392 C268 420 272 446 262 470 Z" opacity=".85" />
    </g>
  </g>); }
  return null;
}

export function Scene({ origin, layer, u }: { origin: OriginId; layer: SceneLayer; u: string }) {
  const C = MAP[origin];
  return <><C layer={layer} u={u} /><Atmos origin={origin} layer={layer} u={`${u}a`} /></>;
}
