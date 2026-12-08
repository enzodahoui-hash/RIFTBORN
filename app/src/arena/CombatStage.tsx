import { useEffect, useImperativeHandle, useRef, useState } from 'preact/hooks';
import { forwardRef } from 'preact/compat';
import { Card } from '@/cards/Card';
import type { CardView } from '@/cards/viewModel';
import { ParticleCanvas, type ParticleHandle } from '@/cards/Particles';
import { Meter } from '@/ui/common';
import { Icon } from '@/art/icons';
import { audio } from '@/audio/engine';
import { useFx } from '@/state/fx';
import { PROVISIONAL } from '@/config/provisional';

/**
 * VISUAL combat choreography. It plays scripted demonstrations; it contains NO combat rules and NO
 * math (life/energy numbers here are purely cosmetic). The future rules engine will emit events
 * with the same names, and this stage will render them.
 */
export type CombatEvent = 'enter' | 'select' | 'energy' | 'reveal' | 'impact' | 'damage' | 'ability' | 'block' | 'fury' | 'ko' | 'victory';
export const COMBAT_EVENTS: { id: CombatEvent; label: string; hint: string }[] = [
  { id: 'enter', label: 'Entrada da carta', hint: 'As cartas entram na arena.' },
  { id: 'select', label: 'Seleção', hint: 'Carta é escolhida e se destaca.' },
  { id: 'energy', label: 'Carregamento de energia', hint: 'Energia converge para a carta.' },
  { id: 'reveal', label: 'Revelação de ataque', hint: 'As cartas viram ao mesmo tempo.' },
  { id: 'impact', label: 'Impacto', hint: 'Choque, onda e faíscas.' },
  { id: 'damage', label: 'Dano', hint: 'Número flutuante e perda de vida.' },
  { id: 'ability', label: 'Habilidade ativada', hint: 'Faixa de habilidade e brilho.' },
  { id: 'block', label: 'Bloqueio', hint: 'Escudo absorve o golpe.' },
  { id: 'fury', label: 'Fúria', hint: 'Aura vermelha, rugido e pulso.' },
  { id: 'ko', label: 'Nocaute', hint: 'A carta se estilhaça.' },
  { id: 'victory', label: 'Vitória', hint: 'Fanfarra e brilho dourado.' },
];

export interface StageApi { play(ev: CombatEvent): Promise<void>; sequence(): Promise<void>; reset(): void }
interface Floater { id: number; side: 'a' | 'b'; text: string; kind: 'dmg' | 'block' | 'heal' | 'text' }
interface Props { a: CardView; b: CardView; speed?: number; class?: string; compact?: boolean; onEvent?: (label: string) => void }

export const CombatStage = forwardRef<StageApi, Props>(function CombatStage({ a, b, speed = 1, class: cls, compact, onEvent }, ref) {
  const fx = useFx();
  const stage = useRef<HTMLDivElement>(null);
  const slotA = useRef<HTMLDivElement>(null); const slotB = useRef<HTMLDivElement>(null);
  const part = useRef<ParticleHandle>(null);
  const [anim, setAnim] = useState<{ a: string; b: string }>({ a: 'idle', b: 'idle' });
  const [down, setDown] = useState({ a: false, b: false });
  const [life, setLife] = useState({ a: 100, b: 100 });
  const [energy, setEnergy] = useState({ a: 100, b: 100 });
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const [fury, setFury] = useState(false);
  const [shield, setShield] = useState(false);
  const [dead, setDead] = useState(false);
  const [shake, setShake] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const [won, setWon] = useState(false);
  const speedRef = useRef(speed); speedRef.current = speed;
  const reduced = useRef(fx.reduced); reduced.current = fx.reduced;
  const alive = useRef(true); useEffect(() => () => { alive.current = false; }, []);
  const fid = useRef(0);

  const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, Math.max(0, ms / speedRef.current * (reduced.current ? 0.5 : 1))));
  const center = (el: HTMLElement | null) => {
    const s = stage.current!.getBoundingClientRect(); const r = el?.getBoundingClientRect(); if (!r) return { x: s.width / 2, y: s.height / 2 };
    return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 };
  };
  const sys = () => part.current?.sys ?? null;
  const emit = (n: number) => Math.round(n * (reduced.current ? 0.3 : 1));
  const float = (side: 'a' | 'b', text: string, kind: Floater['kind']) => { const id = ++fid.current; setFloaters(f => [...f, { id, side, text, kind }]); setTimeout(() => alive.current && setFloaters(f => f.filter(x => x.id !== id)), 1300 / speedRef.current); };
  const doShake = (amt = 1) => { if (!reduced.current) { setShake(amt); setTimeout(() => alive.current && setShake(0), 420 / speedRef.current); } };
  const doFlash = (c: string) => { setFlash(c); setTimeout(() => alive.current && setFlash(null), (reduced.current ? 160 : 220) / speedRef.current); };
  const label = (t: string) => onEvent?.(t);

  const reset = () => {
    setAnim({ a: 'idle', b: 'idle' }); setDown({ a: false, b: false }); setLife({ a: 100, b: 100 }); setEnergy({ a: 100, b: 100 }); setFloaters([]);
    setBanner(null); setFury(false); setShield(false); setDead(false); setWon(false); sys()?.clear();
  };

  const E: Record<CombatEvent, () => Promise<void>> = {
    async enter() {
      label('Entrada da carta'); reset(); setDown({ a: true, b: true }); setAnim({ a: 'enter', b: 'enter' }); audio.sfx('enter');
      await sleep(750); const c = center(slotA.current), d = center(slotB.current); sys()?.burst(c.x, c.y + 80, emit(18), '#d9c8ff', { speed: 180, spread: 1.4, angle: -1.57, kind: 'dust', life: 0.9 }); sys()?.burst(d.x, d.y + 80, emit(18), '#d9c8ff', { speed: 180, spread: 1.4, angle: -1.57, kind: 'dust', life: 0.9 });
      setAnim({ a: 'idle', b: 'idle' });
    },
    async select() { label('Seleção'); audio.sfx('select'); setAnim({ a: 'select', b: 'idle' }); const c = center(slotA.current); sys()?.ring(c.x, c.y, '#f1c768', 220); sys()?.burst(c.x, c.y, emit(16), '#ffe9a8', { kind: 'sparkles', speed: 120, life: 1 }); await sleep(700); },
    async energy() {
      label('Carregamento de energia'); audio.sfx('energy'); setAnim({ a: 'charge', b: 'charge' });
      const c = center(slotA.current), d = center(slotB.current);
      for (let i = 0; i < 6; i++) { sys()?.burst(c.x + (Math.random() - 0.5) * 220, c.y + 180, emit(6), '#2fd3c0', { kind: 'sparkles', speed: 160, spread: 0.9, angle: -1.57, g: -140, life: 0.9, size: 2.2 }); sys()?.burst(d.x + (Math.random() - 0.5) * 220, d.y + 180, emit(6), '#2fd3c0', { kind: 'sparkles', speed: 160, spread: 0.9, angle: -1.57, g: -140, life: 0.9, size: 2.2 }); await sleep(110); }
      setEnergy(e => ({ a: Math.max(20, e.a - 35), b: Math.max(20, e.b - 28) })); await sleep(450); setAnim({ a: 'idle', b: 'idle' });
    },
    async reveal() {
      label('Revelação de ataque'); setAnim({ a: 'flip', b: 'flip' }); audio.sfx('whoosh'); await sleep(260); setDown({ a: false, b: false }); await sleep(380);
      const c = center(slotA.current), d = center(slotB.current); sys()?.ring(c.x, c.y, '#fff', 200); sys()?.ring(d.x, d.y, '#fff', 200); setAnim({ a: 'idle', b: 'idle' });
    },
    async impact() {
      label('Impacto'); setAnim({ a: 'strike-a', b: 'wait' }); audio.sfx('whoosh'); await sleep(230);
      const s = stage.current!.getBoundingClientRect(); const p = { x: s.width / 2, y: s.height * 0.5 };
      audio.sfx('impact'); doFlash('rgba(255,255,255,.85)'); doShake(1); setAnim({ a: 'strike-a', b: 'hit' });
      sys()?.ring(p.x, p.y, '#fff3d0', 340); sys()?.ring(p.x, p.y, '#f1c768', 220); sys()?.burst(p.x, p.y, emit(46), '#ffd88a', { speed: 520, life: 0.8, size: 3, g: 380 }); sys()?.burst(p.x, p.y, emit(18), '#ffffff', { kind: 'shard', speed: 420, life: 0.7, size: 4, g: 520 });
      await sleep(90); await sleep(420); setAnim({ a: 'idle', b: 'idle' });
    },
    async damage() {
      label('Dano'); float('b', '-5', 'dmg'); setLife(l => ({ ...l, b: Math.max(8, l.b - 34) })); setAnim({ a: 'idle', b: 'hit' }); await sleep(420); setAnim({ a: 'idle', b: 'idle' }); setEnergy(e => e);
    },
    async ability() {
      label('Habilidade ativada'); audio.sfx('ability'); setBanner(a.abilityName); setAnim({ a: 'ability', b: 'idle' });
      const c = center(slotA.current); sys()?.ring(c.x, c.y, a.rarity === 'comum' ? '#f1c768' : '#a47bff', 300); sys()?.burst(c.x, c.y, emit(40), '#c9b0ff', { kind: 'sparkles', speed: 260, life: 1.1, size: 2.4, g: -40 });
      doFlash('rgba(164,123,255,.45)'); await sleep(1100); setBanner(null); setAnim({ a: 'idle', b: 'idle' });
    },
    async block() {
      label('Bloqueio'); setShield(true); setAnim({ a: 'strike-a', b: 'wait' }); audio.sfx('whoosh'); await sleep(240);
      audio.sfx('block'); doShake(0.5); const d = center(slotB.current); sys()?.ring(d.x, d.y, '#4aa0ff', 280); sys()?.burst(d.x - 40, d.y, emit(30), '#bfe0ff', { speed: 380, spread: 1.6, angle: Math.PI, life: 0.6, g: 200 });
      float('b', 'BLOQUEADO', 'block'); await sleep(750); setShield(false); setAnim({ a: 'idle', b: 'idle' });
    },
    async fury() {
      label('Fúria'); audio.sfx('fury'); setFury(true); setAnim({ a: 'fury', b: 'idle' }); doShake(0.6);
      const c = center(slotA.current); sys()?.setAmbient('embers', '#ff5a3a', reduced.current ? 6 : 36); sys()?.burst(c.x, c.y + 60, emit(36), '#ff6a3a', { speed: 300, spread: 1.6, angle: -1.57, g: -120, life: 1.2, size: 3 });
      await sleep(1500); sys()?.setAmbient(null, '#fff', 0); await sleep(300);
    },
    async ko() {
      label('Nocaute'); audio.sfx('ko'); setAnim({ a: 'idle', b: 'ko' }); doShake(1.2); doFlash('rgba(255,90,100,.4)');
      const d = center(slotB.current); sys()?.burst(d.x, d.y, emit(70), '#d9c8ff', { kind: 'shard', speed: 560, life: 1.2, size: 5, g: 700 }); sys()?.ring(d.x, d.y, '#ff5a64', 320); setLife(l => ({ ...l, b: 0 })); setDead(true); await sleep(1100);
    },
    async victory() {
      label('Vitória'); audio.sfx('victory'); setWon(true); setAnim({ a: 'win', b: 'ko' }); const c = center(slotA.current);
      for (let i = 0; i < 4; i++) { sys()?.burst(c.x + (Math.random() - 0.5) * 300, c.y - 60, emit(36), ['#ffe08a', '#f1c768', '#fff3d0', '#ff9a6a'][i], { kind: 'sparkles', speed: 380, life: 1.6, size: 2.6, g: 160 }); await sleep(260); }
      await sleep(600);
    },
  };

  useImperativeHandle(ref, () => ({
    async play(ev) { await E[ev](); },
    async sequence() { reset(); for (const ev of ['enter', 'select', 'energy', 'reveal', 'impact', 'damage', 'ability', 'block', 'fury', 'ko', 'victory'] as CombatEvent[]) { if (!alive.current) return; await E[ev](); await sleep(180); } },
    reset,
  }));
  useEffect(() => { reset(); }, [a.key, b.key]);

  const flipCls = (side: 'a' | 'b') => (anim[side] === 'flip' ? 'is-flipping' : '');
  return (
    <div ref={stage} class={`cstage ${cls ?? ''} ${compact ? 'cstage--compact' : ''}`} data-shake={shake || undefined} data-fury={fury ? 'on' : undefined}>
      <div class="cstage__bg" />
      <div class="cstage__hud">
        <div class="cstage__side"><b>{a.name}</b><Meter v={life.a} kind="life" /><Meter v={energy.a} kind="energy" thin /></div>
        <div class="cstage__vs">VS</div>
        <div class="cstage__side cstage__side--r"><b>{b.name}</b><Meter v={life.b} kind="life" /><Meter v={energy.b} kind="energy" thin /></div>
      </div>
      <div class="cstage__arena">
        <div ref={slotA} class={`cslot cslot--a ${flipCls('a')}`} data-anim={anim.a} data-fury={fury ? 'on' : undefined}><Card view={a} variant="arena" faceDown={down.a} interactive={false} />{fury && <div class="cslot__fury" />}</div>
        <div ref={slotB} class={`cslot cslot--b ${flipCls('b')}`} data-anim={anim.b} data-dead={dead ? 'on' : undefined}><Card view={b} variant="arena" faceDown={down.b} interactive={false} />{shield && <div class="cslot__shield"><Icon name="shield" size={64} /></div>}</div>
        {floaters.map(f => <span key={f.id} class={`floater floater--${f.kind} floater--${f.side}`}>{f.text}</span>)}
      </div>
      {banner && <div class="cstage__banner"><span>{banner}</span></div>}
      {won && <div class="cstage__victory"><span class="eyebrow">Demonstração</span><b>Vitória</b></div>}
      {flash && <div class="cstage__flash" style={`background:${flash}`} />}
      <ParticleCanvas ref={part} kind={null} rate={0} max={420} class="cstage__particles" />
      {fury && <div class="cstage__vignette" />}
      <div class="cstage__tag demo-tag">Coreografia demonstrativa — sem regras</div>
    </div>
  );
});
export const LIFE_MAX_PROVISIONAL = PROVISIONAL.startLife;
