import { useEffect, useState } from 'preact/hooks';
import { settingsStore, type Settings } from './stores';

export interface FxProfile {
  level: 'low' | 'medium' | 'high' | 'ultra';
  animate: boolean; // ambient looping animation
  tilt: boolean; // pointer/touch driven 3D tilt
  parallax: boolean;
  particles: number; // 0..1 multiplier
  aura: boolean;
  reduced: boolean; // prefers-reduced-motion in effect
}

function detectAuto(): 'low' | 'medium' | 'high' {
  if (typeof navigator === 'undefined') return 'medium';
  const coarse = matchMedia('(pointer: coarse)').matches;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  if (mem <= 2 || cores <= 2) return 'low';
  if (coarse) return mem <= 4 || cores <= 4 ? 'low' : 'medium';
  return cores >= 8 ? 'high' : 'medium';
}

export function computeFx(s: Settings): FxProfile {
  const mql = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)').matches : false;
  const reduced = s.reduceMotion === 'on' || (s.reduceMotion === 'auto' && mql);
  const level = s.quality === 'auto' ? detectAuto() : s.quality;
  const heavy = s.heavyFx && !reduced;
  const base: Record<FxProfile['level'], Omit<FxProfile, 'level' | 'reduced'>> = {
    low: { animate: false, tilt: false, parallax: false, particles: 0, aura: false },
    medium: { animate: true, tilt: true, parallax: false, particles: 0, aura: false },
    high: { animate: true, tilt: true, parallax: true, particles: 0.6, aura: true },
    ultra: { animate: true, tilt: true, parallax: true, particles: 1, aura: true },
  };
  const b = base[level];
  return {
    level, reduced,
    animate: b.animate && !reduced,
    tilt: b.tilt && !reduced,
    parallax: b.parallax && !reduced,
    particles: heavy ? b.particles : 0,
    aura: heavy && b.aura,
  };
}

export function useFx(): FxProfile {
  const [fx, setFx] = useState(() => computeFx(settingsStore.get()));
  useEffect(() => {
    const upd = () => setFx(computeFx(settingsStore.get()));
    const unsub = settingsStore.subscribe(upd);
    const mql = matchMedia('(prefers-reduced-motion: reduce)');
    mql.addEventListener('change', upd);
    return () => { unsub(); mql.removeEventListener('change', upd); };
  }, []);
  return fx;
}

/** Mirrors settings onto <html> data-attributes so CSS can react without JS per element. */
export function applyRootSettings() {
  const apply = () => {
    const s = settingsStore.get();
    const fx = computeFx(s);
    const r = document.documentElement;
    r.dataset.quality = fx.level;
    r.dataset.motion = fx.animate ? 'on' : 'off';
    r.dataset.reduced = fx.reduced ? 'true' : 'false';
    r.dataset.contrast = s.highContrast ? 'high' : 'normal';
    r.dataset.demo = s.demoBadges ? 'on' : 'off';
    r.style.setProperty('--text-scale', String(s.textScale));
  };
  apply();
  settingsStore.subscribe(apply);
}
