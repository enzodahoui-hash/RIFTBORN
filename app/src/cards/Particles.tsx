import { useEffect, useImperativeHandle, useRef } from 'preact/hooks';
import { forwardRef } from 'preact/compat';
import { ParticleSystem, type ParticleKind } from './particleSystem';

export interface ParticleHandle { sys: ParticleSystem | null }
interface Props { kind?: ParticleKind | null; color?: string; rate?: number; max?: number; class?: string }
/** Canvas overlay. `rate` is particles/second; 0 disables ambient emission (no rAF work at all). */
export const ParticleCanvas = forwardRef<ParticleHandle, Props>(function ParticleCanvas({ kind = 'sparkles', color = '#ffe9a8', rate = 10, max = 160, class: cls }, ref) {
  const cv = useRef<HTMLCanvasElement>(null);
  const sys = useRef<ParticleSystem | null>(null);
  useImperativeHandle(ref, () => ({ get sys() { return sys.current; } }), []);
  useEffect(() => {
    const el = cv.current!; const s = new ParticleSystem(el); sys.current = s; s.maxParticles = max; s.resize();
    const ro = new ResizeObserver(() => s.resize()); ro.observe(el);
    const io = new IntersectionObserver(e => { s.visible = e[0].isIntersecting; }); io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); s.destroy(); sys.current = null; };
  }, []);
  useEffect(() => { sys.current?.setAmbient(rate > 0 ? kind : null, color, rate); if (rate <= 0) sys.current?.clear(); }, [kind, color, rate]);
  return <canvas ref={cv} class={`particles ${cls ?? ''}`} aria-hidden="true" />;
});
