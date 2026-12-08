import { useEffect, useRef } from 'preact/hooks';
import { lerp } from '@/lib/rng';

export interface TiltOpts { enabled: boolean; max?: number; idle?: boolean; touchLock?: boolean; scale?: number }
/**
 * Drives CSS variables on `el` (no re-render): --rx/--ry (deg), --px/--py (-1..1), --mx/--my (0..100),
 * --pa (angle), --ph (0..1 hover amount). Works for mouse (hover) and touch/pen (press & drag).
 * `idle` makes a slow automatic sweep when nobody is interacting (showcase cards).
 */
export function useTilt(ref: { current: HTMLElement | null }, o: TiltOpts) {
  const st = useRef({ tx: 0, ty: 0, x: 0, y: 0, th: 0, h: 0, over: false, raf: 0, t0: 0 });
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const s = st.current; const max = o.max ?? 14;
    const set = () => {
      el.style.setProperty('--rx', (-s.y * max).toFixed(2)); el.style.setProperty('--ry', (s.x * max).toFixed(2));
      el.style.setProperty('--px', s.x.toFixed(3)); el.style.setProperty('--py', s.y.toFixed(3));
      el.style.setProperty('--mx', ((s.x * 0.5 + 0.5) * 100).toFixed(1)); el.style.setProperty('--my', ((s.y * 0.5 + 0.5) * 100).toFixed(1));
      el.style.setProperty('--pa', (Math.atan2(s.y, s.x) * 57.2958 + 90).toFixed(1)); el.style.setProperty('--ph', s.h.toFixed(3));
      el.style.setProperty('--sc', String(1 + s.h * (o.scale ?? 0.03)));
    };
    const loop = (now: number) => {
      if (!s.t0) s.t0 = now;
      if (o.idle && !s.over) { const t = (now - s.t0) / 1000; s.tx = Math.sin(t * 0.7) * 0.55; s.ty = Math.cos(t * 0.5) * 0.4; s.th = 0.45; }
      s.x = lerp(s.x, s.tx, 0.14); s.y = lerp(s.y, s.ty, 0.14); s.h = lerp(s.h, s.th, 0.12);
      set();
      const settled = Math.abs(s.x - s.tx) < 0.002 && Math.abs(s.y - s.ty) < 0.002 && Math.abs(s.h - s.th) < 0.002;
      if (settled && !o.idle) { s.raf = 0; return; }
      s.raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!s.raf) s.raf = requestAnimationFrame(loop); };
    const pos = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      s.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)); s.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)); s.th = 1; kick();
    };
    const leave = () => { s.over = false; s.tx = 0; s.ty = 0; s.th = 0; kick(); };
    const down = (e: PointerEvent) => { s.over = true; if (e.pointerType !== 'mouse') { try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ } } pos(e); };
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { s.over = true; pos(e); } else if (s.over) pos(e); };
    const up = (e: PointerEvent) => { if (e.pointerType !== 'mouse') leave(); };
    if (o.enabled) {
      el.addEventListener('pointerenter', move); el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
      el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      if (o.idle) kick();
    } else { s.tx = s.ty = s.th = 0; kick(); }
    return () => {
      cancelAnimationFrame(s.raf); s.raf = 0;
      el.removeEventListener('pointerenter', move); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
    };
  }, [o.enabled, o.max, o.idle, o.scale]);
}
