/** Small canvas particle engine (no dependencies). One instance per canvas. */
export type ParticleKind = 'embers' | 'sparkles' | 'aura' | 'dust' | 'burst' | 'shard' | 'ring';
interface P { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; g: number; drag: number; kind: ParticleKind; tw: number; rot: number; vr: number }

export class ParticleSystem {
  private ps: P[] = []; private raf = 0; private last = 0; private running = false; private w = 1; private h = 1; private dpr = 1;
  private ctx: CanvasRenderingContext2D | null;
  maxParticles = 220; ambient: { kind: ParticleKind; color: string; rate: number } | null = null; private acc = 0; visible = true;
  constructor(private canvas: HTMLCanvasElement) { this.ctx = canvas.getContext('2d'); }
  resize() {
    const r = this.canvas.getBoundingClientRect(); this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    this.canvas.width = Math.round(this.w * this.dpr); this.canvas.height = Math.round(this.h * this.dpr);
  }
  get size() { return { w: this.w, h: this.h }; }
  setAmbient(kind: ParticleKind | null, color: string, rate: number) { this.ambient = kind && rate > 0 ? { kind, color, rate } : null; if (this.ambient) this.start(); }
  burst(x: number, y: number, n: number, color: string, opts: { speed?: number; size?: number; life?: number; kind?: ParticleKind; g?: number; spread?: number; angle?: number } = {}) {
    const room = this.maxParticles - this.ps.length; n = Math.min(n, Math.max(0, room));
    for (let i = 0; i < n; i++) {
      const a = (opts.angle ?? 0) + (opts.spread === undefined ? Math.random() * Math.PI * 2 : (Math.random() - 0.5) * opts.spread);
      const sp = (opts.speed ?? 240) * (0.3 + Math.random() * 0.9);
      const k = opts.kind ?? 'burst';
      this.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: (opts.life ?? 0.9) * (0.6 + Math.random() * 0.8), size: (opts.size ?? 3) * (0.5 + Math.random()), color, g: opts.g ?? 260, drag: 1.8, kind: k, tw: Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12 });
    }
    this.start();
  }
  ring(x: number, y: number, color: string, size = 260) { this.ps.push({ x, y, vx: 0, vy: 0, life: 0, max: 0.55, size, color, g: 0, drag: 0, kind: 'ring', tw: 0, rot: 0, vr: 0 }); this.start(); }
  private spawnAmbient(dt: number) {
    const a = this.ambient; if (!a) return; this.acc += dt * a.rate;
    while (this.acc >= 1 && this.ps.length < this.maxParticles) {
      this.acc -= 1; const x = Math.random() * this.w, y = a.kind === 'aura' ? this.h * (0.9 + Math.random() * 0.1) : a.kind === 'embers' ? this.h * (0.7 + Math.random() * 0.4) : Math.random() * this.h;
      const edge = a.kind === 'aura' ? (Math.random() < 0.5 ? Math.random() * this.w * 0.12 : this.w - Math.random() * this.w * 0.12) : x;
      this.ps.push({ x: edge, y, vx: (Math.random() - 0.5) * 18, vy: a.kind === 'sparkles' || a.kind === 'dust' ? (Math.random() - 0.5) * 8 : -(20 + Math.random() * 50), life: 0, max: 1.4 + Math.random() * 1.8, size: a.kind === 'aura' ? 2 + Math.random() * 3 : 0.8 + Math.random() * 2.2, color: a.color, g: 0, drag: 0.2, kind: a.kind, tw: Math.random() * 6, rot: 0, vr: 0 });
    }
    this.acc = Math.min(this.acc, 4);
  }
  start() { if (this.running || !this.ctx) return; this.running = true; this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  clear() { this.ps.length = 0; this.ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height); }
  private tick = (now: number) => {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    const c = this.ctx!;
    if (!this.visible || document.hidden) { this.raf = requestAnimationFrame(this.tick); return; }
    this.spawnAmbient(dt);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h); c.globalCompositeOperation = 'lighter';
    for (let i = this.ps.length - 1; i >= 0; i--) {
      const p = this.ps[i]; p.life += dt; const t = p.life / p.max;
      if (t >= 1) { this.ps.splice(i, 1); continue; }
      const damp = Math.exp(-p.drag * dt); p.vx *= damp; p.vy = p.vy * damp + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      let a = 1 - t;
      if (p.kind === 'sparkles' || p.kind === 'dust') a = Math.sin(t * Math.PI) * (0.6 + 0.4 * Math.sin(p.tw + p.life * 9));
      if (p.kind === 'aura' || p.kind === 'embers') a = Math.sin(t * Math.PI);
      c.globalAlpha = Math.max(0, a); c.fillStyle = p.color; c.strokeStyle = p.color;
      if (p.kind === 'ring') { c.lineWidth = 3 * (1 - t) + 1; c.beginPath(); c.arc(p.x, p.y, p.size * (0.1 + t * 0.9), 0, 6.283); c.stroke(); continue; }
      if (p.kind === 'shard') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.beginPath(); c.moveTo(0, -p.size * 2); c.lineTo(p.size, p.size); c.lineTo(-p.size, p.size * 0.6); c.closePath(); c.fill(); c.restore(); continue; }
      if (p.kind === 'sparkles') { const s = p.size * (1.2 + Math.sin(p.tw + p.life * 8) * 0.4); c.beginPath(); c.moveTo(p.x - s * 2, p.y); c.lineTo(p.x, p.y - s * 0.4); c.lineTo(p.x + s * 2, p.y); c.lineTo(p.x, p.y + s * 0.4); c.closePath(); c.moveTo(p.x, p.y - s * 2); c.lineTo(p.x + s * 0.4, p.y); c.lineTo(p.x, p.y + s * 2); c.lineTo(p.x - s * 0.4, p.y); c.closePath(); c.fill(); continue; }
      c.beginPath(); c.arc(p.x, p.y, p.size, 0, 6.283); c.fill();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (this.ps.length === 0 && !this.ambient) { this.running = false; c.clearRect(0, 0, this.w, this.h); return; }
    this.raf = requestAnimationFrame(this.tick);
  };
  destroy() { this.stop(); this.ps.length = 0; }
}
