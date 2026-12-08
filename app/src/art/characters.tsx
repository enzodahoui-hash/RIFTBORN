import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';

/**
 * PLACEHOLDER ART — procedural vector characters (original shapes, drawn in code).
 * They exist to validate the card system and art direction. They are NOT final art.
 * Coordinate space: 300 x 420 (viewBox), head near (150,170). Elements may extend
 * outside the box (negative y / x) on purpose: that is what "Frame Break" uses.
 */
export const INK = '#0b0912';

interface CelProps { d: string; fill: string; shade: string; u: string; id: string; sw?: number; dx?: number; dy?: number; children?: ComponentChildren }
/** Comic cel shape: base shade + offset lit shape clipped to the silhouette + ink outline. */
export function Cel({ d, fill, shade, u, id, sw = 5, dx = -9, dy = -7, children }: CelProps) {
  const cid = `${u}-${id}`;
  return (
    <g>
      <clipPath id={cid}><path d={d} /></clipPath>
      <path d={d} fill={shade} />
      <g clip-path={`url(#${cid})`}>
        <path d={d} fill={fill} transform={`translate(${dx} ${dy})`} />
        {children}
      </g>
      <path d={d} fill="none" stroke={INK} stroke-width={sw} stroke-linejoin="round" stroke-linecap="round" />
    </g>
  );
}

const line = (d: string, w = 4, c = INK) => <path d={d} fill="none" stroke={c} stroke-width={w} stroke-linecap="round" stroke-linejoin="round" />;
const torso = (x: number, w: number, top = 262) => `M${x} 425 C${x} 345 ${x + 8} 290 ${x + 42} ${top} L${150 - 34} ${top - 16} L${150 + 34} ${top - 16} L${x + w - 42} ${top} C${x + w - 8} 290 ${x + w} 345 ${x + w} 425 Z`;
const neck = (u: string, tone: string, sh: string, y = 212, w = 26, h = 60) => <Cel u={u} id="neck" d={`M${150 - w} ${y} L${150 + w} ${y} L${150 + w + 6} ${y + h} L${150 - w - 6} ${y + h} Z`} fill={tone} shade={sh} />;
/**
 * Painted eye: almond sclera, iris with depth (ring + pupil + two catchlights) clipped to the opening,
 * heavy upper lid with a flick and a soft lower lid. Replaces the round "googly" eyes.
 */
function Eye({ x, y, w = 15, h = 11, look = 0, c = '#fff', pupil = INK }: { x: number; y: number; w?: number; h?: number; look?: number; c?: string; pupil?: string; lid?: number }) {
  const id = 'e' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const hh = Math.max(6, h);
  const top = y - hh * 0.95, bot = y + hh * 0.6;
  const sclera = `M${x - w} ${y + 1} C${x - w * 0.55} ${top} ${x + w * 0.45} ${top} ${x + w} ${y - 1} C${x + w * 0.5} ${bot} ${x - w * 0.5} ${bot} ${x - w} ${y + 1} Z`;
  const ix = x + look * 0.7, iy = y - hh * 0.05, ir = Math.min(hh * 0.68, w * 0.52);
  const iris = pupil === INK ? '#5b3a24' : pupil;
  return (<g>
    <clipPath id={id}><path d={sclera} /></clipPath>
    <path d={sclera} fill={c === '#fff' ? '#f3ece2' : c} />
    <g clip-path={`url(#${id})`}>
      <circle cx={ix} cy={iy} r={ir} fill={iris} />
      <circle cx={ix} cy={iy} r={ir} fill="none" stroke={INK} stroke-width="1.6" opacity=".55" />
      <circle cx={ix} cy={iy + ir * 0.2} r={ir * 0.62} fill="#fff" opacity=".12" />
      <circle cx={ix} cy={iy} r={ir * 0.46} fill={INK} />
      <path d={`M${x - w} ${y - hh * 0.2} C${x - w * 0.4} ${top - 2} ${x + w * 0.4} ${top - 2} ${x + w} ${y - hh * 0.25} L${x + w} ${top - 6} L${x - w} ${top - 6} Z`} fill={INK} opacity=".22" />
    </g>
    <circle cx={ix - ir * 0.38} cy={iy - ir * 0.4} r={Math.max(1.6, ir * 0.3)} fill="#fff" />
    <circle cx={ix + ir * 0.35} cy={iy + ir * 0.32} r={Math.max(0.9, ir * 0.13)} fill="#fff" opacity=".85" />
    <path d={`M${x - w - 3} ${y + 3} C${x - w * 0.55} ${top - 1} ${x + w * 0.45} ${top - 1} ${x + w + 2} ${y - 2} l5 -4`} fill="none" stroke={INK} stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
    <path d={`M${x - w * 0.6} ${bot - 1.5} C${x - w * 0.2} ${bot + 1} ${x + w * 0.3} ${bot + 1} ${x + w * 0.75} ${bot - 2.5}`} fill="none" stroke={INK} stroke-width="1.6" stroke-linecap="round" opacity=".55" />
  </g>);
}
const glowEye = (x: number, y: number, c: string, w = 14, h = 6, tilt = 0) => (
  <g transform={`rotate(${tilt} ${x} ${y})`}><ellipse cx={x} cy={y} rx={w * 1.8} ry={h * 2.4} fill={c} opacity=".25" /><ellipse cx={x} cy={y} rx={w} ry={h} fill={c} stroke={INK} stroke-width="2.5" /><ellipse cx={x} cy={y} rx={w * 0.45} ry={h * 0.5} fill="#fff" /></g>
);

interface CharProps { u: string }
type CharFn = (p: CharProps) => preact.JSX.Element;

/* ---------- SINDICATO ---------- */
const DonCapone: CharFn = ({ u }) => (
  <g>
    <Cel u={u} id="body" d={torso(18, 264, 258)} fill="#35324a" shade="#1b1a2a" >
      {[50, 80, 110, 190, 220, 250].map(x => <line x1={x} y1="260" x2={x - 6} y2="425" stroke="#5b5878" stroke-width="2" opacity=".6" />)}
    </Cel>
    <path d="M118 262 L150 330 L182 262 L168 252 L150 280 L132 252 Z" fill="#f4efe6" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    <path d="M142 276 L158 276 L164 318 L150 346 L136 318 Z" fill="#c9302c" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    <path d="M92 262 L132 348 L108 425 L60 425 Z M208 262 L168 348 L192 425 L240 425 Z" fill="#272538" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    <path d="M200 330 q18 20 34 6" fill="none" stroke="#f2c14e" stroke-width="4" />
    <circle cx="236" cy="338" r="6" fill="#f2c14e" stroke={INK} stroke-width="3" />
    {neck(u, '#d9a07c', '#b27a58', 214, 34)}
    <Cel u={u} id="head" d="M82 168 C82 108 112 98 150 98 C188 98 218 108 218 168 C218 214 190 238 150 238 C110 238 82 214 82 168 Z" fill="#eab48e" shade="#c58660" />
    <path d="M64 120 C80 106 110 98 150 98 C190 98 220 106 236 120 C230 136 200 128 150 128 C100 128 70 136 64 120 Z" fill="#14121c" stroke={INK} stroke-width="4" />
    <Cel u={u} id="hat" d="M96 118 L96 52 C96 10 120 -14 150 -14 C180 -14 204 10 204 52 L204 118 Z" fill="#2a2840" shade="#14121e" />
    <path d="M96 100 H204 V118 H96 Z" fill="#c9302c" stroke={INK} stroke-width="4" />
    <path d="M40 124 C70 104 110 112 150 112 C190 112 230 104 260 124 C250 140 200 128 150 128 C100 128 50 140 40 124 Z" fill="#2a2840" stroke={INK} stroke-width="5" stroke-linejoin="round" />
    <path d="M96 150 q16 -14 36 -4" stroke={INK} stroke-width="9" fill="none" stroke-linecap="round" />
    <path d="M204 150 q-16 -14 -36 -4" stroke={INK} stroke-width="9" fill="none" stroke-linecap="round" />
    <Eye x={122} y={160} w={14} h={9} look={3} /><Eye x={178} y={160} w={14} h={9} look={-3} />
    <path d="M144 176 q6 14 12 0" fill="none" stroke="#a8643e" stroke-width="4" stroke-linecap="round" />
    <path d="M122 212 q28 14 58 -2" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
  </g>
);

const MadameRouge: CharFn = ({ u }) => (
  <g>
    <path d="M70 130 C20 150 -20 230 14 330 C30 380 60 400 74 340 C60 280 66 210 100 170 Z" fill="#34206a" stroke={INK} stroke-width="5" stroke-linejoin="round" />
    <Cel u={u} id="body" d={torso(34, 232, 268)} fill="#1c1624" shade="#0e0a14" />
    <path d="M98 270 C120 330 180 330 202 270 C190 262 170 258 150 258 C130 258 110 262 98 270 Z" fill="#f0c9b2" stroke={INK} stroke-width="4" />
    <path d="M40 300 C60 270 80 280 90 330 M260 300 C240 270 220 280 210 330" stroke="#7a4ff0" stroke-width="12" fill="none" stroke-linecap="round" />
    <Cel u={u} id="neck" d="M128 214 H172 L178 272 H122 Z" fill="#f2cfb8" shade="#d09f86" />
    <path d="M120 250 q30 22 60 0" fill="none" stroke="#f2c14e" stroke-width="4" /><circle cx="150" cy="272" r="7" fill="#7a4ff0" stroke={INK} stroke-width="3" />
    <Cel u={u} id="head" d="M96 168 C96 120 118 104 150 104 C182 104 204 120 204 168 C204 208 182 238 150 238 C118 238 96 208 96 168 Z" fill="#f4d4be" shade="#d6a58d" />
    <path d="M92 168 C88 104 120 70 160 74 C204 78 220 128 208 170 C204 140 190 118 150 118 C112 118 98 140 92 168 Z" fill="#4a2a8a" stroke={INK} stroke-width="5" stroke-linejoin="round" />
    <path d="M208 160 C238 190 236 260 210 330 C214 270 206 220 196 190 Z" fill="#34206a" stroke={INK} stroke-width="4" />
    <Cel u={u} id="hat" d="M70 86 C100 52 170 40 214 70 C190 66 130 70 96 98 Z" fill="#1c1624" shade="#0e0a14" />
    <path d="M200 64 C230 20 262 -20 280 -30 C262 6 250 40 226 76 Z" fill="#7a4ff0" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    <path d="M214 66 C240 30 252 0 276 -22" stroke="#f2c14e" stroke-width="3" fill="none" />
    <path d="M110 148 q16 -12 34 -4 M190 148 q-16 -12 -34 -4" stroke={INK} stroke-width="5" fill="none" stroke-linecap="round" />
    <g><ellipse cx="127" cy="164" rx="15" ry="9" fill="#fff" stroke={INK} stroke-width="3" /><circle cx="130" cy="165" r="6" fill="#5a2a3a" /><path d="M110 158 q18 -14 36 0" stroke={INK} stroke-width="5" fill="none" /><path d="M110 158 l-8 -8 M118 154 l-4 -10" stroke={INK} stroke-width="3" /></g>
    <g><ellipse cx="173" cy="164" rx="15" ry="9" fill="#fff" stroke={INK} stroke-width="3" /><circle cx="170" cy="165" r="6" fill="#5a2a3a" /><path d="M154 158 q18 -14 36 0" stroke={INK} stroke-width="5" fill="none" /><path d="M190 158 l8 -8 M182 154 l4 -10" stroke={INK} stroke-width="3" /></g>
    <path d="M150 168 q-4 16 4 20" stroke="#c48a74" stroke-width="3.5" fill="none" stroke-linecap="round" />
    <path d="M128 204 q22 -12 44 0 q-8 16 -22 16 q-14 0 -22 -16 Z" fill="#d1182e" stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
    <path d="M132 204 q18 -6 36 0" fill="none" stroke="#ff8a98" stroke-width="2.5" />
    <circle cx="94" cy="190" r="6" fill="#f2c14e" stroke={INK} stroke-width="3" /><path d="M94 196 v22" stroke="#f2c14e" stroke-width="4" />
  </g>
);

/* ---------- IMPÉRIO ---------- */
const OExilado: CharFn = ({ u }) => (
  <g>
    <path d="M10 425 C0 330 40 270 80 250 L220 250 C260 270 300 330 290 425 Z" fill="#14264f" stroke={INK} stroke-width="5" />
    <Cel u={u} id="body" d={torso(26, 248, 264)} fill="#7f8aa3" shade="#3e4760" />
    <Cel u={u} id="pl" d="M20 290 C20 240 60 226 100 252 L92 312 C60 320 34 312 20 290 Z" fill="#9aa5bf" shade="#4a5470" />
    <Cel u={u} id="pr" d="M280 290 C280 240 240 226 200 252 L208 312 C240 320 266 312 280 290 Z" fill="#9aa5bf" shade="#4a5470" />
    <path d="M30 276 L60 262 M270 276 L240 262" stroke="#f0c860" stroke-width="4" />
    <path d="M120 300 L150 330 L180 300 L150 276 Z" fill="#f0c860" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    {neck(u, '#cfae94', '#a2826a', 214, 28)}
    <path d="M70 186 C60 100 100 60 150 56 C200 60 240 100 230 186 C230 250 200 270 150 270 C100 270 70 250 70 186 Z" fill="#14264f" stroke={INK} stroke-width="5" />
    <Cel u={u} id="head" d="M100 168 C100 124 122 110 150 110 C178 110 200 124 200 168 C200 206 180 236 150 236 C120 236 100 206 100 168 Z" fill="#dcbaa0" shade="#b38c74" />
    <path d="M104 190 C112 232 140 242 150 242 C160 242 188 232 196 190 C190 214 170 224 150 224 C130 224 110 214 104 190 Z" fill="#cfd2dc" stroke={INK} stroke-width="3" />
    <path d="M168 120 L136 214" stroke="#a23a3a" stroke-width="5" stroke-linecap="round" /><path d="M160 150 l16 8 M152 176 l16 8" stroke="#a23a3a" stroke-width="3" />
    <path d="M112 146 L144 156 M188 146 L156 156" stroke={INK} stroke-width="7" stroke-linecap="round" />
    <Eye x={124} y={168} w={12} h={7} look={0} c="#e8eef8" pupil="#2a4a8a" /><Eye x={176} y={168} w={12} h={7} look={0} c="#e8eef8" pupil="#2a4a8a" />
    {line('M132 212 q18 -6 36 0', 5)}
    <g class="art-crown"><path d="M100 120 L92 70 L120 94 L136 40 L152 92 L172 26 L182 92 L208 62 L202 122 Z" fill="#f0c860" stroke={INK} stroke-width="5" stroke-linejoin="round" /><path d="M172 26 L150 70 L176 74" fill="none" stroke={INK} stroke-width="3" /><circle cx="136" cy="62" r="5" fill="#ea4b3a" stroke={INK} stroke-width="2" /><path d="M150 100 H206" stroke="#a87a1a" stroke-width="4" /></g>
  </g>
);

const Kenshi: CharFn = ({ u }) => (
  <g>
    <Cel u={u} id="body" d={torso(30, 240, 266)} fill="#2e3d8a" shade="#18214e" />
    <path d="M110 262 L150 340 L190 262 L170 250 L150 292 L130 250 Z" fill="#e9e2d0" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    <path d="M52 300 H110 M190 300 H248" stroke="#f0c860" stroke-width="5" />
    <path d="M226 -26 L246 -30 L262 150 L240 160 Z" fill="#2a2a38" stroke={INK} stroke-width="4" /><path d="M230 -10 L240 -12 L252 130" stroke="#cfd6e8" stroke-width="3" fill="none" /><rect x="224" y="140" width="34" height="14" rx="3" transform="rotate(-8 224 140)" fill="#f0c860" stroke={INK} stroke-width="3" />
    {neck(u, '#e4bd9c', '#bc8f70', 214, 24)}
    <Cel u={u} id="head" d="M100 166 C100 122 124 108 150 108 C176 108 200 122 200 166 C200 206 180 236 150 236 C124 236 100 206 100 166 Z" fill="#edc7a6" shade="#c79a78" />
    <path d="M98 150 C96 100 120 84 150 84 C182 84 204 100 202 150 C190 122 170 116 150 116 C128 116 110 122 98 150 Z" fill="#17141f" stroke={INK} stroke-width="4" />
    <path d="M130 90 C124 40 138 6 150 -18 C162 6 176 40 170 90 Z" fill="#17141f" stroke={INK} stroke-width="4" /><path d="M146 -10 C142 20 144 50 148 80" stroke="#46405a" stroke-width="3" fill="none" />
    <path d="M98 136 H202 V152 H98 Z" fill="#2f6fe0" stroke={INK} stroke-width="4" /><path d="M200 140 q30 8 40 34 M200 148 q24 18 26 44" stroke="#2f6fe0" stroke-width="7" fill="none" stroke-linecap="round" />
    <path d="M110 164 L140 170 M190 164 L160 170" stroke={INK} stroke-width="6" stroke-linecap="round" />
    <Eye x={124} y={180} w={14} h={7} look={2} pupil="#2b3f73" /><Eye x={176} y={180} w={14} h={7} look={2} pupil="#2b3f73" />
    {line('M138 214 h24', 4)}{line('M146 184 q4 12 10 0', 3, '#a8785a')}
  </g>
);

/* ---------- SUBMUNDO ---------- */
const Nyx: CharFn = ({ u }) => (
  <g>
    <path d="M0 425 C-6 330 34 266 90 240 L210 240 C266 266 306 330 300 425 Z" fill="#0c1b22" stroke={INK} stroke-width="5" />
    <path d="M10 425 C8 340 44 286 96 262" stroke="#35e0c0" stroke-width="4" fill="none" opacity=".9" /><path d="M290 425 C292 340 256 286 204 262" stroke="#35e0c0" stroke-width="4" fill="none" opacity=".9" />
    <Cel u={u} id="body" d={torso(60, 180, 270)} fill="#17323a" shade="#0a171c" />
    <path d="M96 258 C110 300 190 300 204 258 C190 276 110 276 96 258 Z" fill="#35e0c0" stroke={INK} stroke-width="3" opacity=".9" />
    <path d="M60 130 C40 40 90 -10 150 -34 C210 -10 260 40 240 130 C250 200 220 262 150 272 C80 262 50 200 60 130 Z" fill="#0f2a32" stroke={INK} stroke-width="5" />
    <path d="M130 -34 C120 -64 140 -80 160 -90 C150 -66 158 -50 170 -36 Z" fill="#0f2a32" stroke={INK} stroke-width="4" />
    <path d="M96 150 C96 118 120 104 150 104 C180 104 204 118 204 150 C204 200 184 232 150 232 C116 232 96 200 96 150 Z" fill="#05090c" stroke={INK} stroke-width="4" />
    <path d="M104 190 C110 226 190 226 196 190 C180 208 120 208 104 190 Z" fill="#17323a" stroke={INK} stroke-width="3" />
    <g class="art-eyes">{glowEye(126, 160, '#35e0c0', 15, 7, 10)}{glowEye(174, 160, '#35e0c0', 15, 7, -10)}</g>
    {line('M112 142 L142 152 M188 142 L158 152', 5, '#0a171c')}
    <path d="M140 205 q10 6 20 0" stroke="#35e0c0" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8" />
    <g class="art-wisp" opacity=".7"><path d="M40 330 q-30 -40 6 -80" stroke="#35e0c0" stroke-width="3" fill="none" /><path d="M262 340 q32 -40 -4 -84" stroke="#35e0c0" stroke-width="3" fill="none" /></g>
  </g>
);

const MaoLeve: CharFn = ({ u }) => (
  <g>
    <Cel u={u} id="body" d={torso(56, 188, 270)} fill="#5a6a3a" shade="#34401e" />
    <path d="M100 270 L150 330 L200 270 L184 258 L150 292 L116 258 Z" fill="#e8dcc0" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    <path d="M90 258 C110 300 190 300 210 258 L214 292 C190 330 110 330 86 292 Z" fill="#c9302c" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    <rect x="70" y="330" width="34" height="30" rx="4" fill="#8a6a3a" stroke={INK} stroke-width="3" transform="rotate(-6 70 330)" />
    {neck(u, '#d7a784', '#ad7f5e', 214, 20)}
    <ellipse cx="84" cy="182" rx="16" ry="24" fill="#d7a784" stroke={INK} stroke-width="4" /><ellipse cx="216" cy="182" rx="16" ry="24" fill="#d7a784" stroke={INK} stroke-width="4" />
    <Cel u={u} id="head" d="M96 160 C96 118 120 106 150 106 C180 106 204 118 204 160 C204 200 184 238 150 238 C116 238 96 200 96 160 Z" fill="#e0b190" shade="#b78560" />
    <path d="M98 150 C104 112 130 100 150 100 C170 100 196 112 202 150 C190 130 170 124 150 124 C130 124 110 130 98 150 Z" fill="#3a2418" stroke={INK} stroke-width="4" />
    <Cel u={u} id="cap" d="M92 126 C92 80 130 62 170 70 C206 78 214 106 210 126 Z" fill="#7a5a3a" shade="#4a3420" />
    <path d="M170 128 C210 120 250 130 262 146 C230 146 200 142 170 136 Z" fill="#4a3420" stroke={INK} stroke-width="4" />
    <path d="M108 142 q14 -10 30 -2 M192 142 q-14 -12 -30 0" stroke={INK} stroke-width="5" fill="none" stroke-linecap="round" />
    <Eye x={124} y={162} w={15} h={13} look={8} /><Eye x={176} y={162} w={15} h={13} look={8} />
    <path d="M148 172 q6 18 -2 22" stroke="#a8785a" stroke-width="3.5" fill="none" stroke-linecap="round" />
    <path d="M112 202 C130 232 170 232 188 202 C170 212 130 212 112 202 Z" fill="#fff" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    <path d="M126 210 l0 8 M138 212 v10 M150 212 v10 M162 212 v10 M174 210 v8" stroke={INK} stroke-width="2" />
    <path d="M110 214 l4 4 M186 214 l-4 4 M120 224 l2 4" stroke="#6a4a3a" stroke-width="3" />
    <g class="art-swing"><path d="M230 300 q10 40 4 74" stroke="#f2c14e" stroke-width="3" fill="none" /><circle cx="232" cy="386" r="22" fill="#f2c14e" stroke={INK} stroke-width="4" /><circle cx="232" cy="386" r="15" fill="#fff6d8" stroke={INK} stroke-width="2.5" /><path d="M232 386 v-9 M232 386 l7 4" stroke={INK} stroke-width="3" stroke-linecap="round" /></g>
  </g>
);

/* ---------- PROJETO ZERO ---------- */
const DrGlitch: CharFn = ({ u }) => (
  <g>
    <Cel u={u} id="body" d={torso(26, 248, 266)} fill="#eef3f6" shade="#a7b6c0" />
    <path d="M120 262 L150 330 L180 262 L166 250 L150 280 L134 250 Z" fill="#37c8e8" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    <path d="M60 330 l24 -8 l4 22 M220 350 l22 6 l-8 20" stroke="#6a4a8a" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7" />
    <rect x="196" y="300" width="34" height="46" rx="5" fill="#7ae4ff" stroke={INK} stroke-width="3.5" /><path d="M204 312 h18 M204 322 h12 M204 332 h18" stroke={INK} stroke-width="2.5" />
    {neck(u, '#e6c2a2', '#bd9575', 214, 22)}
    <Cel u={u} id="head" d="M100 164 C100 122 122 108 150 108 C178 108 200 122 200 164 C200 204 180 232 150 232 C120 232 100 204 100 164 Z" fill="#efc8a8" shade="#c79d7c" />
    <g>{[[96, 120, 70, 40], [110, 100, 94, 14], [132, 90, 130, -16], [156, 88, 160, -30], [180, 94, 196, -12], [200, 108, 232, 6], [208, 130, 250, 60], [92, 140, 52, 96]].map(([x, y, tx, ty]) => <path d={`M${x} ${y} L${tx} ${ty} L${x + 14} ${y + 14} Z`} fill="#2fd3e0" stroke={INK} stroke-width="4" stroke-linejoin="round" />)}</g>
    <path d="M96 132 C100 106 130 96 150 96 C172 96 200 106 204 132 C190 118 170 116 150 116 C130 116 112 118 96 132 Z" fill="#2fd3e0" stroke={INK} stroke-width="4" />
    <rect x="98" y="136" width="104" height="14" rx="6" fill="#2a2f3a" stroke={INK} stroke-width="4" />
    <g class="art-lens"><circle cx="126" cy="164" r="26" fill="#7ae4ff" stroke={INK} stroke-width="5" /><circle cx="126" cy="164" r="17" fill="#06222c" stroke="#e8f8ff" stroke-width="2" /><circle cx="126" cy="164" r="8" fill="#37c8e8" /></g>
    <circle cx="176" cy="166" r="17" fill="#fff" stroke={INK} stroke-width="5" /><circle cx="178" cy="168" r="6" fill={INK} /><circle cx="176" cy="166" r="22" fill="none" stroke="#2a2f3a" stroke-width="5" />
    <path d="M104 134 L146 146 M196 132 L158 150" stroke={INK} stroke-width="6" stroke-linecap="round" />
    <path d="M118 202 C132 226 172 226 184 198 C168 208 134 210 118 202 Z" fill="#fff" stroke={INK} stroke-width="4" stroke-linejoin="round" /><path d="M146 206 v12" stroke={INK} stroke-width="3" />
    <g class="art-spark" fill="none" stroke="#7ae4ff" stroke-width="3" stroke-linecap="round"><path d="M250 70 l-14 22 l16 -6 l-12 26" /><path d="M40 200 l16 -14 l-4 14 l16 -10" /></g>
  </g>
);

const MK09: CharFn = ({ u }) => (
  <g>
    <Cel u={u} id="body" d={torso(14, 272, 262)} fill="#aab4c0" shade="#5e6876" />
    <Cel u={u} id="pl" d="M14 300 C14 240 56 226 98 250 L92 316 C56 324 24 318 14 300 Z" fill="#c4ccd6" shade="#6e7886" />
    <Cel u={u} id="pr" d="M286 300 C286 240 244 226 202 250 L208 316 C244 324 276 318 286 300 Z" fill="#c4ccd6" shade="#6e7886" />
    <path d="M30 296 l40 -14 M30 312 l36 -12" stroke="#f0c040" stroke-width="7" /><path d="M270 296 l-40 -14 M270 312 l-36 -12" stroke="#f0c040" stroke-width="7" />
    <rect x="124" y="300" width="52" height="48" rx="6" fill="#26303c" stroke={INK} stroke-width="4" /><text x="150" y="334" text-anchor="middle" font-family="Big Shoulders Display Variable, sans-serif" font-weight="900" font-size="30" fill="#7ae4ff">09</text>
    <rect x="128" y="214" width="44" height="50" fill="#5e6876" stroke={INK} stroke-width="4" /><path d="M128 228 h44 M128 242 h44" stroke={INK} stroke-width="3" />
    <path d="M148 110 V30 M148 30 L148 -24" stroke="#6e7886" stroke-width="7" stroke-linecap="round" /><circle cx="148" cy="-28" r="11" fill="#ea4b3a" stroke={INK} stroke-width="4" /><circle cx="148" cy="-28" r="18" fill="#ea4b3a" opacity=".25" />
    <Cel u={u} id="head" d="M92 150 C92 112 112 100 150 100 C188 100 208 112 208 150 L208 200 C208 226 186 240 150 240 C114 240 92 226 92 200 Z" fill="#c4ccd6" shade="#6e7886" />
    <rect x="104" y="136" width="92" height="46" rx="14" fill="#06222c" stroke={INK} stroke-width="5" />
    <g class="art-visor"><rect x="112" y="152" width="76" height="14" rx="7" fill="#37c8e8" /><rect x="112" y="152" width="76" height="14" rx="7" fill="#e8f8ff" opacity=".5" /></g>
    <path d="M118 206 h64 M118 216 h64 M118 226 h64" stroke={INK} stroke-width="3" /><circle cx="100" cy="190" r="6" fill="#f0c040" stroke={INK} stroke-width="3" /><circle cx="200" cy="190" r="6" fill="#f0c040" stroke={INK} stroke-width="3" />
    <path d="M100 120 L130 112 M200 120 L170 112" stroke={INK} stroke-width="5" stroke-linecap="round" />
  </g>
);

/* ---------- SELVAGENS ---------- */
const Brutus: CharFn = ({ u }) => (
  <g>
    <rect x="236" y="-20" width="48" height="300" rx="22" transform="rotate(14 236 -20)" fill="#7a4a24" stroke={INK} stroke-width="5" /><path d="M262 20 l14 26 M254 86 l18 14 M262 150 l12 20" stroke="#4a2c14" stroke-width="5" />
    <Cel u={u} id="body" d={torso(6, 288, 262)} fill="#b5683a" shade="#7a3f1e" />
    <path d="M30 276 C60 240 100 250 120 268 C110 300 70 310 30 296 Z M270 276 C240 240 200 250 180 268 C190 300 230 310 270 296 Z" fill="#6a4426" stroke={INK} stroke-width="5" stroke-linejoin="round" />
    <path d="M50 262 q12 -14 24 0 M226 262 q12 -14 24 0" stroke="#e0a050" stroke-width="7" stroke-linecap="round" fill="none" />
    <path d="M80 270 C100 320 200 320 220 270 C200 262 100 262 80 270 Z" fill="#c8a06a" stroke={INK} stroke-width="4" />
    <path d="M92 276 l10 20 l10 -20 M118 280 l10 22 l10 -22 M144 282 l10 22 l10 -22 M170 280 l10 22 l10 -22" fill="none" stroke="#8a6a3a" stroke-width="3" />
    {neck(u, '#c07a48', '#8a4a26', 212, 38)}
    <Cel u={u} id="head" d="M70 166 C70 110 108 98 150 98 C192 98 230 110 230 166 C230 214 198 244 150 244 C102 244 70 214 70 166 Z" fill="#c07a48" shade="#8a4a26" />
    <path d="M84 130 C100 100 130 94 150 94 C170 94 200 100 216 130 C190 116 110 116 84 130 Z" fill="#4a2c14" stroke={INK} stroke-width="4" />
    <path d="M90 140 L138 156 M210 140 L162 156" stroke={INK} stroke-width="10" stroke-linecap="round" />
    <Eye x={118} y={166} w={9} h={7} look={0} c="#f4ecc8" pupil="#2a1a0a" /><Eye x={182} y={166} w={9} h={7} look={0} c="#f4ecc8" pupil="#2a1a0a" />
    <path d="M142 176 q8 14 16 0" stroke="#8a4a26" stroke-width="5" fill="none" stroke-linecap="round" />
    <path d="M104 206 C120 196 180 196 196 206 C196 232 170 238 150 238 C130 238 104 232 104 206 Z" fill="#2a1410" stroke={INK} stroke-width="4" />
    <path d="M112 202 L122 172 L132 202 Z M188 202 L178 172 L168 202 Z" fill="#f4ecc8" stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
    <path d="M126 224 l8 -12 l8 12 M158 224 l8 -12 l8 12" fill="#f4ecc8" stroke={INK} stroke-width="2.5" />
  </g>
);

const Frangolino: CharFn = ({ u }) => (
  <g>
    <g class="art-tail"><path d="M30 340 C-10 280 -6 200 30 150 C30 220 50 260 80 290 Z" fill="#d83a3a" stroke={INK} stroke-width="4" /><path d="M50 340 C20 270 30 210 60 170 C64 230 80 270 100 300 Z" fill="#f2b23a" stroke={INK} stroke-width="4" /></g>
    <Cel u={u} id="body" d={torso(48, 204, 276)} fill="#f4ecd0" shade="#c9bd94" />
    {[96, 124, 150, 176, 204].map(x => <path d={`M${x - 16} 300 q16 16 32 0`} fill="none" stroke="#c9bd94" stroke-width="3.5" />)}
    <path d="M70 290 C90 262 120 268 130 280 C120 304 90 312 70 290 Z M230 290 C210 262 180 268 170 280 C180 304 210 312 230 290 Z" fill="#8a5a2a" stroke={INK} stroke-width="4" />
    <path d="M96 270 q54 40 108 0 L214 292 q-64 44 -128 0 Z" fill="#c9302c" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    <path d="M244 360 L262 140" stroke="#8a5a2a" stroke-width="7" stroke-linecap="round" /><path d="M256 150 L266 96 L276 150 Z" fill="#dfe6f0" stroke={INK} stroke-width="3.5" />
    <Cel u={u} id="head" d="M82 170 C82 118 112 102 150 102 C188 102 218 118 218 170 C218 214 190 242 150 242 C110 242 82 214 82 170 Z" fill="#fbf4dc" shade="#d8cca4" />
    <path d="M104 106 C80 70 96 20 120 -10 C124 30 140 50 150 66 C148 30 166 -22 188 -34 C196 6 194 44 190 80 C210 56 226 20 250 4 C256 50 232 88 210 112 Z" fill="#d83a3a" stroke={INK} stroke-width="5" stroke-linejoin="round" />
    <path d="M86 128 H214 V146 H86 Z" fill="#c9302c" stroke={INK} stroke-width="4" /><circle cx="150" cy="137" r="8" fill="#f4ecd0" stroke={INK} stroke-width="3" />
    <path d="M96 150 L134 168 M204 150 L166 168" stroke={INK} stroke-width="9" stroke-linecap="round" />
    <circle cx="120" cy="176" r="13" fill="#fff" stroke={INK} stroke-width="4" /><circle cx="122" cy="178" r="6" fill={INK} />
    <circle cx="180" cy="176" r="13" fill="#fff" stroke={INK} stroke-width="4" /><circle cx="178" cy="178" r="6" fill={INK} />
    <path d="M132 192 L168 192 L150 232 Z" fill="#f2a22a" stroke={INK} stroke-width="4.5" stroke-linejoin="round" /><path d="M136 204 h28" stroke={INK} stroke-width="3" />
    <path d="M138 240 C134 266 166 266 162 240" fill="#d83a3a" stroke={INK} stroke-width="4" />
  </g>
);

/* ---------- ABISMO ---------- */
const Mordek: CharFn = ({ u }) => (
  <g>
    <path d="M0 425 C-8 330 40 270 96 244 L204 244 C260 270 308 330 300 425 Z" fill="#1c1456" stroke={INK} stroke-width="5" />
    <Cel u={u} id="body" d={torso(40, 220, 270)} fill="#2c2090" shade="#150e50" />
    <path d="M60 300 C90 330 120 330 150 316 C180 330 210 330 240 300" fill="none" stroke="#4aa0ff" stroke-width="4" /><path d="M70 340 q40 20 80 0 q40 20 80 0" fill="none" stroke="#4aa0ff" stroke-width="3" opacity=".7" />
    <circle cx="150" cy="320" r="18" fill="#4aa0ff" stroke={INK} stroke-width="4" /><circle cx="150" cy="320" r="30" fill="#4aa0ff" opacity=".25" class="art-pulse" />
    {neck(u, '#8aa8d8', '#5b78a8', 212, 26)}
    <Cel u={u} id="head" d="M92 168 C92 120 118 104 150 104 C182 104 208 120 208 168 C208 210 186 240 150 240 C114 240 92 210 92 168 Z" fill="#9ab6e2" shade="#6382b8" />
    <g class="art-tent">{[[112, 226, -26], [128, 238, -10], [150, 244, 0], [172, 238, 10], [188, 226, 26]].map(([x, y, s], i) => <path d={`M${x} ${y} q${s * 1.6} 40 ${s * 0.6} 64 q${-s * 0.4} 22 ${s * 1.2} 36`} fill="none" stroke="#6382b8" stroke-width={11 - Math.abs(i - 2) * 1.4} stroke-linecap="round" />)}</g>
    <path d="M96 150 q-14 -16 -6 -36 M204 150 q14 -16 6 -36" stroke={INK} stroke-width="5" fill="none" />
    <path d="M100 138 L140 152 M200 138 L160 152" stroke={INK} stroke-width="7" stroke-linecap="round" />
    <ellipse cx="124" cy="166" rx="16" ry="12" fill="#05031a" stroke={INK} stroke-width="4" /><circle cx="124" cy="166" r="6" fill="#a47bff" /><ellipse cx="176" cy="166" rx="16" ry="12" fill="#05031a" stroke={INK} stroke-width="4" /><circle cx="176" cy="166" r="6" fill="#a47bff" />
    <path d="M96 190 l12 6 M96 202 l12 6 M204 190 l-12 6 M204 202 l-12 6" stroke="#4a6aa0" stroke-width="3" />
    <path d="M132 208 q18 10 36 0" stroke={INK} stroke-width="4" fill="none" stroke-linecap="round" />
    <g class="art-crown"><path d="M92 120 C80 70 110 20 150 -26 C190 20 220 70 208 120 C190 100 110 100 92 120 Z" fill="#7a4ff0" stroke={INK} stroke-width="5" stroke-linejoin="round" /><path d="M150 -20 C130 20 120 70 124 108 M150 -20 C170 20 180 70 176 108 M150 -20 V104" stroke="#d2c0ff" stroke-width="3" fill="none" /></g>
  </g>
);

const Vespera: CharFn = ({ u }) => (
  <g>
    <defs>
      <linearGradient id={`${u}-dusk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb35a" /><stop offset=".5" stop-color="#e0507a" /><stop offset="1" stop-color="#4a2aa0" /></linearGradient>
      <linearGradient id={`${u}-split`} x1="0" y1="0" x2="1" y2="0"><stop offset=".5" stop-color="#f6dcc6" /><stop offset=".5" stop-color="#6a5a9a" /></linearGradient>
    </defs>
    <path d="M60 130 C0 160 -30 280 20 400 C40 340 56 280 90 230 Z" fill={`url(#${u}-dusk)`} stroke={INK} stroke-width="5" stroke-linejoin="round" />
    <path d="M240 130 C300 160 330 280 280 400 C260 340 244 280 210 230 Z" fill={`url(#${u}-dusk)`} stroke={INK} stroke-width="5" stroke-linejoin="round" />
    <Cel u={u} id="body" d={torso(40, 220, 268)} fill="#3a2480" shade="#1c1050" />
    <path d="M70 330 q20 -20 40 0 M190 340 q20 -20 40 0" stroke="#ffd8a0" stroke-width="3" fill="none" /><circle cx="86" cy="368" r="3" fill="#ffe8b0" /><circle cx="214" cy="378" r="3" fill="#ffe8b0" /><circle cx="150" cy="352" r="3" fill="#ffe8b0" />
    <path d="M84 270 C100 240 130 248 150 262 C170 248 200 240 216 270 C190 292 110 292 84 270 Z" fill="#e0507a" stroke={INK} stroke-width="4" />
    {neck(u, '#cdbcdc', '#8c7cae', 212, 22)}
    <Cel u={u} id="head" d="M100 166 C100 122 122 108 150 108 C178 108 200 122 200 166 C200 206 180 236 150 236 C120 236 100 206 100 166 Z" fill="#f2dcc8" shade="#c4a8a8" />
    <path d="M150 108 C178 108 200 122 200 166 C200 206 180 236 150 236 Z" fill="#5a4a8a" opacity=".85" />
    <path d="M150 108 V236" stroke={INK} stroke-width="3" />
    <path d="M96 150 C86 90 120 60 160 62 C210 64 224 110 204 150 C206 120 186 100 150 100 C116 100 100 120 96 150 Z" fill={`url(#${u}-dusk)`} stroke={INK} stroke-width="5" />
    <path d="M70 80 C40 60 20 20 30 -20 C60 0 90 30 104 74 Z M230 80 C260 60 280 20 270 -20 C240 0 210 30 196 74 Z" fill="#ffd8a0" stroke={INK} stroke-width="5" stroke-linejoin="round" />
    <circle cx="150" cy="46" r="22" fill="#ffe8b0" stroke={INK} stroke-width="4" /><circle cx="160" cy="40" r="19" fill="#4a2aa0" />
    <path d="M110 146 q16 -10 32 0 M190 146 q-16 -10 -32 0" stroke={INK} stroke-width="5" fill="none" stroke-linecap="round" />
    <ellipse cx="126" cy="166" rx="14" ry="7" fill="#fff6d8" stroke={INK} stroke-width="3.5" /><circle cx="126" cy="166" r="4" fill="#e0507a" />
    <ellipse cx="174" cy="166" rx="14" ry="7" fill="#1a1040" stroke={INK} stroke-width="3.5" /><circle cx="174" cy="166" r="4" fill="#ffd8a0" />
    <path d="M136 208 q14 6 28 0" stroke={INK} stroke-width="4" fill="none" stroke-linecap="round" />
    <g class="art-twinkle" fill="#fff6d8"><circle cx="60" cy="200" r="3" /><circle cx="250" cy="170" r="3" /><circle cx="40" cy="260" r="2.5" /><circle cx="266" cy="250" r="2.5" /></g>
  </g>
);

export const CHARACTER_RENDERERS: Record<string, CharFn> = {
  'don-capone': DonCapone, 'madame-rouge': MadameRouge, 'o-exilado': OExilado, 'kenshi': Kenshi,
  'nyx': Nyx, 'mao-leve': MaoLeve, 'dr-glitch': DrGlitch, 'mk-09': MK09,
  'brutus': Brutus, 'frangolino': Frangolino, 'mordek': Mordek, 'vespera': Vespera,
};
/** Approximate face anchor per character (for skin overlays). */
export const FACE_ANCHOR: Record<string, { x: number; y: number }> = {
  'don-capone': { x: 150, y: 168 }, 'madame-rouge': { x: 150, y: 168 }, 'o-exilado': { x: 150, y: 168 }, 'kenshi': { x: 150, y: 168 },
  'nyx': { x: 150, y: 168 }, 'mao-leve': { x: 150, y: 164 }, 'dr-glitch': { x: 150, y: 168 }, 'mk-09': { x: 150, y: 170 },
  'brutus': { x: 150, y: 170 }, 'frangolino': { x: 150, y: 176 }, 'mordek': { x: 150, y: 170 }, 'vespera': { x: 150, y: 168 },
};
