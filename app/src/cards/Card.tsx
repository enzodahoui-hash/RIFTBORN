import { useId, useMemo, useRef } from 'preact/hooks';
import type { CardView } from './viewModel';
import { IV_LABELS, patternFromSeed } from './viewModel';
import { ArtLayer } from '@/art/CharacterArt';
import { RASTER_ART } from '@/art/rasterArt';
import { OriginSymbol } from '@/art/emblems';
import { Icon } from '@/art/icons';
import { ORIGINS, RARITIES, FINISHES } from '@/config/universe';
import { PROVISIONAL } from '@/config/provisional';
import { useFx } from '@/state/fx';
import { useTilt } from './useTilt';
import { ParticleCanvas } from './Particles';
import type { FinishId, RarityId } from '@/domain/types';

export type CardVariant = 'compact' | 'arena' | 'inspect' | 'market' | 'cinematic' | 'deck';

/** Per-card visual tuning. Used by the Card Lab to compare combinations in real time. */
export interface FxConfig {
  tilt: boolean; tiltMax: number; parallax: number; holo: number; sheen: number; glitter: number; spot: number; texture: number;
  particles: number; aura: number; ambient: boolean; idle: boolean; breakFrame: boolean; light: { x: number; y: number } | null; lightPower: number;
}
export const FX_DEFAULTS: Record<CardVariant, FxConfig> = {
  compact:   { tilt: true, tiltMax: 10, parallax: 0.7, holo: 0.9, sheen: 0.9, glitter: 0.9, spot: 0.7, texture: 0.6, particles: 0, aura: 0.0, ambient: false, idle: false, breakFrame: true, light: null, lightPower: 1 },
  deck:      { tilt: false, tiltMax: 0, parallax: 0, holo: 0.7, sheen: 0.6, glitter: 0.6, spot: 0, texture: 0.5, particles: 0, aura: 0, ambient: false, idle: false, breakFrame: false, light: null, lightPower: 1 },
  arena:     { tilt: true, tiltMax: 8, parallax: 0.8, holo: 0.9, sheen: 0.9, glitter: 0.9, spot: 0.8, texture: 0.6, particles: 0.35, aura: 0.6, ambient: true, idle: false, breakFrame: true, light: null, lightPower: 1 },
  market:    { tilt: true, tiltMax: 10, parallax: 0.7, holo: 0.9, sheen: 0.9, glitter: 0.9, spot: 0.7, texture: 0.6, particles: 0, aura: 0.2, ambient: false, idle: false, breakFrame: true, light: null, lightPower: 1 },
  inspect:   { tilt: true, tiltMax: 18, parallax: 1, holo: 1, sheen: 1, glitter: 1, spot: 1, texture: 0.7, particles: 0.7, aura: 0.8, ambient: true, idle: false, breakFrame: true, light: null, lightPower: 1 },
  cinematic: { tilt: true, tiltMax: 16, parallax: 1, holo: 1, sheen: 1, glitter: 1, spot: 1, texture: 0.7, particles: 1, aura: 1, ambient: true, idle: true, breakFrame: true, light: null, lightPower: 1 },
};

export interface CardProps {
  view: CardView; variant?: CardVariant; fx?: Partial<FxConfig>; interactive?: boolean; faceDown?: boolean; selected?: boolean; dimmed?: boolean;
  onClick?: () => void; class?: string; style?: string; badge?: preact.ComponentChildren; label?: string;
  /** Allow Lab to bypass the global quality profile (to preview low/high). */
  ignoreProfile?: boolean;
}

/* ---------- frame (SVG, ring only, window is transparent) ---------- */
const OUTER = 'M34 0 H466 L500 34 V666 L466 700 H34 L0 666 V34 Z';
const INNER = 'M52 20 H448 L480 52 V648 L448 680 H52 L20 648 V52 Z';
function materialStops(finish: FinishId, rar: RarityId): [string, number][] {
  const r = RARITIES[rar];
  switch (finish) {
    case 'chrome': return [['#f7fbff', 0], ['#8993ad', 0.22], ['#e6ecf8', 0.45], ['#4a5268', 0.7], ['#d0d9ec', 1]];
    case 'gold': return [['#fff1b8', 0], ['#e0a93a', 0.28], ['#8a5a10', 0.55], ['#ffd876', 0.8], ['#b8780f', 1]];
    case 'prisma': return [['#ff9ec0', 0], ['#ffe08a', 0.2], ['#8af0c8', 0.4], ['#8aaaff', 0.6], ['#d49aff', 0.8], ['#ff9ec0', 1]];
    case 'obsidiana': return [['#2a2050', 0], ['#07050d', 0.35], ['#1a1238', 0.6], ['#050409', 1]];
    case 'cosmica': return [['#5a3ad0', 0], ['#12063a', 0.35], ['#2fd3c0', 0.6], ['#1a0a4a', 0.8], ['#7c52ff', 1]];
    default: return [[r.light, 0], [r.main, 0.4], [r.dark, 0.75], [r.main, 1]];
  }
}
function Frame({ u, finish, rarity }: { u: string; finish: FinishId; rarity: RarityId }) {
  const r = RARITIES[rarity]; const t = r.tier;
  const stops = materialStops(finish, rarity);
  const edge = finish === 'obsidiana' ? '#7c52ff' : finish === 'cosmica' ? '#2fd3c0' : r.light;
  return (
    <svg class="card-frame" viewBox="0 0 500 700" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-mat`} x1="0" y1="0" x2="1" y2="1">{stops.map(([c, o]) => <stop offset={o} stop-color={c} />)}</linearGradient>
        <linearGradient id={`${u}-bevel`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55" /><stop offset=".2" stop-color="#fff" stop-opacity="0" /><stop offset=".8" stop-color="#000" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity=".5" /></linearGradient>
      </defs>
      <path d={`${OUTER} ${INNER}`} fill-rule="evenodd" fill={`url(#${u}-mat)`} />
      <path d={`${OUTER} ${INNER}`} fill-rule="evenodd" fill={`url(#${u}-bevel)`} />
      <path d={OUTER} fill="none" stroke="#06050b" stroke-width="5" stroke-linejoin="round" />
      <path d={INNER} fill="none" stroke="#06050b" stroke-width="4" stroke-linejoin="round" />
      <path d="M56 26 H444 L474 56 V644 L444 674 H56 L26 644 V56 Z" fill="none" stroke={edge} stroke-width="1.6" opacity=".75" />
      {finish !== 'original' && <path d="M62 32 H438 L468 62 V638 L438 668 H62 L32 638 V62 Z" fill="none" stroke={r.main} stroke-width="3" opacity=".9" />}
      {t >= 2 && [[120, 10], [380, 10], [120, 690], [380, 690], [10, 170], [10, 530], [490, 170], [490, 530]].map(([x, y]) => <circle cx={x} cy={y} r="4.2" fill={r.light} stroke="#06050b" stroke-width="1.6" />)}
      {t >= 3 && <path d="M40 8 H460 M40 692 H460" stroke="#06050b" stroke-width="1.5" opacity=".55" />}
      {t >= 4 && <g fill="none" stroke={r.light} stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 112 V56 L56 22 H112" /><path d="M478 112 V56 L444 22 H388" /><path d="M22 588 V644 L56 678 H112" /><path d="M478 588 V644 L444 678 H388" /></g>}
      {t >= 5 && <g stroke="#06050b" stroke-width="4" stroke-linejoin="round"><path d="M168 22 Q250 -14 332 22 L304 38 Q250 14 196 38 Z" fill={r.light} /><circle cx="250" cy="16" r="9" fill={r.main} /></g>}
      {t >= 6 && <g fill={r.main} stroke="#06050b" stroke-width="4" stroke-linejoin="round"><path d="M0 250 L26 282 L0 314 L10 282 Z" /><path d="M500 250 L474 282 L500 314 L490 282 Z" /><path d="M0 386 L26 418 L0 450 L10 418 Z" /><path d="M500 386 L474 418 L500 450 L490 418 Z" /></g>}
      {/* gem row = rarity tier count (shape + count, not only colour) */}
      <g>{Array.from({ length: r.gems }, (_, i) => { const x = 250 + (i - (r.gems - 1) / 2) * 26; return <path d={`M${x} 0 l10 11 l-10 11 l-10 -11 Z`} fill={r.light} stroke="#06050b" stroke-width="1.6" />; })}</g>
    </svg>
  );
}

function Plates({ u, rarity, origin, finish }: { u: string; rarity: RarityId; origin: keyof typeof ORIGINS; finish: FinishId }) {
  const r = RARITIES[rarity]; const o = ORIGINS[origin];
  const edge = finish === 'obsidiana' ? '#7c52ff' : finish === 'gold' ? '#ffe08a' : r.light;
  return (
    <svg class="card-plates" viewBox="0 0 500 700" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-np`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0912" stop-opacity=".72" /><stop offset=".25" stop-color="#0b0912" stop-opacity=".94" /><stop offset="1" stop-color="#06050b" stop-opacity=".98" /></linearGradient>
        <linearGradient id={`${u}-badge`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color={r.main} /><stop offset="1" stop-color={r.dark} /></linearGradient>
      </defs>
      <path d="M20 606 L72 586 H428 L480 606 V680 H20 Z" fill={`url(#${u}-np)`} />
      <path d="M20 606 L72 586 H428 L480 606" fill="none" stroke={edge} stroke-width="2.4" />
      <path d="M24 614 L74 596" stroke={o.primary} stroke-width="3" /><path d="M476 614 L426 596" stroke={o.primary} stroke-width="3" />
      {/* power badge (hex) */}
      <path d="M74 494 L118 518 V566 L74 590 L30 566 V518 Z" fill={`url(#${u}-badge)`} stroke="#06050b" stroke-width="4.5" stroke-linejoin="round" />
      <path d="M74 502 L111 522 V562 L74 582 L37 562 V522 Z" fill="none" stroke={edge} stroke-width="1.6" opacity=".8" />
      {/* damage badge (shield) */}
      <path d="M426 494 H466 V550 C466 570 446 584 426 592 C406 584 386 570 386 550 V494 Z" fill={`url(#${u}-badge)`} stroke="#06050b" stroke-width="4.5" stroke-linejoin="round" />
      <path d="M426 502 H459 V549 C459 566 442 578 426 585 C410 578 393 566 393 549 V502 Z" fill="none" stroke={edge} stroke-width="1.6" opacity=".8" />
      {/* origin medallion */}
      <circle cx="66" cy="70" r="40" fill="#0b0912" fill-opacity=".9" stroke="#06050b" stroke-width="5" />
      <circle cx="66" cy="70" r="35" fill="none" stroke={o.primary} stroke-width="4.5" /><circle cx="66" cy="70" r="29" fill="none" stroke={o.accent} stroke-width="1.2" opacity=".7" />
      {/* IV chip */}
      <path d="M392 36 H462 L478 52 V120 H392 Z" fill="#0b0912" fill-opacity=".9" stroke="#06050b" stroke-width="4.5" stroke-linejoin="round" />
      <path d="M397 41 H460 L473 54 V115 H397 Z" fill="none" stroke={edge} stroke-width="1.4" opacity=".7" />
    </svg>
  );
}

const starPath = 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z';
const clean = (s: string) => s.replace(/[^a-zA-Z0-9]/g, '');

export function Card(p: CardProps) {
  const { view, variant = 'compact' } = p;
  const rid = clean(useId());
  const u = `c${rid}`;
  const root = useRef<HTMLDivElement>(null);
  const prof = useFx();
  const base = FX_DEFAULTS[variant];
  const fx: FxConfig = { ...base, ...p.fx };
  const profLevel = p.ignoreProfile ? { tilt: true, parallax: true, particles: 1, aura: true, animate: true, reduced: false } : prof;
  const interactive = p.interactive !== false && variant !== 'deck' && !p.faceDown;
  const tiltOn = fx.tilt && profLevel.tilt && interactive;
  useTilt(root, { enabled: tiltOn, max: fx.tiltMax, idle: fx.idle && profLevel.animate && !profLevel.reduced, scale: variant === 'compact' || variant === 'market' ? 0.04 : 0.02 });

  const pat = useMemo(() => patternFromSeed(view.patternSeed), [view.patternSeed]);
  const rar = RARITIES[view.rarity]; const ori = ORIGINS[view.origin];
  const par = profLevel.parallax ? fx.parallax : 0;
  const particleRate = Math.round(18 * fx.particles * profLevel.particles);
  const wantParticles = particleRate > 0 && (variant === 'inspect' || variant === 'cinematic' || variant === 'arena');
  const pcolor = view.finish === 'cosmica' ? '#b9a3ff' : view.finish === 'obsidiana' ? '#a47bff' : view.finish === 'gold' ? '#ffe08a' : rar.light;
  const pkind = view.finish === 'cosmica' ? 'dust' : view.finish === 'obsidiana' ? 'embers' : view.finish === 'original' ? 'embers' : 'sparkles';
  const aura = Math.min(1, fx.aura * (profLevel.aura ? 1 : 0));
  const light = fx.light;
  const nameScale = view.name.length > 12 ? 0.82 : view.name.length > 9 ? 0.92 : 1;
  const ivTotal = view.ivPct;

  const styleVars: Record<string, string | number> = {
    '--rar-main': rar.main, '--rar-light': rar.light, '--rar-dark': rar.dark, '--ori': ori.primary, '--ori-glow': ori.glow,
    '--k-par': par, '--k-holo': fx.holo, '--k-sheen': fx.sheen, '--k-glit': fx.glitter, '--k-spot': fx.spot, '--k-tex': fx.texture, '--k-aura': aura,
    '--seed-ang': pat.ang, '--seed-hue': pat.hue, '--seed-scale': `${pat.scale}px`, '--lp': fx.lightPower,
  };
  if (light) { styleVars['--lx'] = light.x; styleVars['--ly'] = light.y; styleVars['--la'] = Math.atan2(light.y - 50, light.x - 50) * 57.2958 + 90; }
  const styleStr = Object.entries(styleVars).map(([k, v]) => `${k}:${v}`).join(';') + (p.style ? ';' + p.style : '');

  const cls = [
    'card', `v-${variant}`, `f-${view.finish}`, `r-${view.rarity}`, `o-${view.origin}`, `s-${view.skin}`,
    fx.ambient && profLevel.animate ? 'ambient' : '', p.selected ? 'is-selected' : '', p.dimmed ? 'is-dimmed' : '', p.faceDown ? 'is-down' : '', p.onClick ? 'is-clickable' : '', p.class ?? '',
  ].filter(Boolean).join(' ');

  const serial = view.serial ? `#${String(view.serial.n).padStart(3, '0')}/${view.serial.of}` : null;
  const aria = `${view.name}, ${rar.name}, ${ori.name}, acabamento ${FINISHES[view.finish].name}, poder ${view.power}, dano ${view.damage}, ${view.stars} estrelas, IV ${view.ivPct}%`;

  if (p.faceDown) return <div ref={root} class={cls} style={styleStr} data-break="off" role="img" aria-label="Carta virada"><CardBackFace origin={view.origin} /></div>;

  const body = (
    <>
      <div class="card-aura" aria-hidden="true" />
      <div class="card-tilt">
        <div class="card-shell">
          <div class="card-window" data-v={variant}>
            <div class="px px-far"><ArtLayer characterId={view.characterId} origin={view.origin} skin={view.skin} layer="far" u={`${u}f`} /></div>
            <div class="px px-mid"><ArtLayer characterId={view.characterId} origin={view.origin} skin={view.skin} layer="mid" u={`${u}m`} /></div>
            <div class="art-grade" />
          </div>
          <Frame u={u} finish={view.finish} rarity={view.rarity} />
        </div>
        <div class="card-char px px-char" data-break={fx.breakFrame ? 'on' : 'off'}>
          <ArtLayer characterId={view.characterId} origin={view.origin} skin={view.skin} layer="char" u={`${u}c`} />
        </div>
        <div class="px px-fg card-fgwin"><ArtLayer characterId={view.characterId} origin={view.origin} skin={view.skin} layer="fg" u={`${u}g`} /></div>
        <Plates u={u} rarity={view.rarity} origin={view.origin} finish={view.finish} />
        <div class="card-text">
          <span class="c-origin"><OriginSymbol origin={view.origin} size={100} color={ori.accent} cut={ori.dark} /></span>
          <span class="c-iv" title="IV (valores individuais)"><small>IV</small><b>{ivTotal}<i>%</i></b>
            <span class="ivbars">{[view.iv.a, view.iv.b, view.iv.c].map((v, i) => <u style={`--v:${(v / PROVISIONAL.ivMax) * 100}%`} title={`${IV_LABELS[i]} ${v}/${PROVISIONAL.ivMax}`} />)}</span></span>
          <span class="c-skin"><i class={`gem gem-${view.skinRarity}`} />{view.skinName}</span>
          <span class="c-power"><small>PODER</small><b>{view.power}</b></span>
          <span class="c-damage"><small>DANO</small><b>{view.damage}</b></span>
          <span class="c-stars" aria-hidden="true">{Array.from({ length: PROVISIONAL.maxStars }, (_, i) => <svg viewBox="0 0 24 24" class={i < view.stars ? 'on' : 'off'}><path d={starPath} /></svg>)}</span>
          <span class="c-ability"><b>{view.abilityName}</b><em>{view.abilityText}</em></span>
          {!RASTER_ART[view.characterId]?.final && <span class="c-ph">ARTE OFICIAL PENDENTE</span>}
          {view.legacy && <span class="c-legacy" title="Personagem do protótipo arquivado como conteúdo legado de desenvolvimento">LEGADO</span>}
          <span class="c-name" style={`--ns:${nameScale}`}>{view.name}</span>
          <span class="c-sub">{view.title}</span>
          <span class="c-edition">{view.edition} · {view.season}{serial ? ` · ${serial}` : ''}</span>
          {p.badge}
        </div>
        <div class="card-fx" aria-hidden="true">
          <div class="fx fx-tone" /><div class="fx fx-art-tex" />
          <div class="fx fx-holo" /><div class="fx fx-stripes" /><div class="fx fx-sheen" />
          <div class="fx fx-glitter" style={`background-image:${pat.glitter}`} />
          <div class="fx fx-stars1" style={`background-image:${pat.stars1}`} /><div class="fx fx-stars2" style={`background-image:${pat.stars2}`} /><div class="fx fx-nebula" />
          <div class="fx fx-cracks" style={`-webkit-mask-image:${pat.cracks};mask-image:${pat.cracks}`} />
          <div class="fx fx-spot" /><div class="fx fx-shade" /><div class="fx fx-rim" /><div class="fx fx-tex" />
          {wantParticles && <ParticleCanvas kind={pkind} color={pcolor} rate={particleRate} />}
        </div>
      </div>
    </>
  );
  const common = { ref: root, class: cls, style: styleStr, 'data-break': fx.breakFrame ? 'on' : 'off', 'data-finish': view.finish } as const;
  return p.onClick
    ? <div {...common} role="button" tabIndex={0} aria-label={aria} aria-pressed={p.selected} onClick={p.onClick} onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.onClick?.(); } }}>{body}</div>
    : <div {...common} role="img" aria-label={aria}>{body}</div>;
}

/** Back of a card (face-down state, reveals, hidden opponent cards). */
export function CardBackFace({ origin }: { origin?: keyof typeof ORIGINS }) {
  const o = origin ? ORIGINS[origin] : null;
  return (
    <div class="card-back">
      <svg viewBox="0 0 500 700" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="cb-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a2250" /><stop offset="1" stop-color="#0b0912" /></linearGradient></defs>
        <path d={OUTER} fill="url(#cb-g)" stroke="#d9a441" stroke-width="8" />
        <path d="M60 60 H440 L460 80 V620 L440 640 H60 L40 620 V80 Z" fill="none" stroke="#d9a441" stroke-width="2" opacity=".6" />
        <g transform="translate(250 350)" fill="none" stroke="#d9a441" stroke-width="3" opacity=".8"><path d="M0 -190 L160 -60 V120 L0 190 L-160 120 V-60 Z" /><path d="M0 -120 L100 -40 V80 L0 120 L-100 80 V-40 Z" opacity=".6" /></g>
      </svg>
      <div class="card-back-mark">{o ? <OriginSymbol origin={origin!} size={130} color={o.primary} /> : <Icon name="sparkle" size={90} />}</div>
    </div>
  );
}
