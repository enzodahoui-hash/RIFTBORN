import { settingsStore } from '@/state/stores';

/**
 * Modular audio architecture. ALL sounds are synthesised in-browser (WebAudio), so there are no
 * third-party audio assets or licences involved. They are PLACEHOLDER-grade sound design meant to
 * validate the architecture (buses, mixing, accessibility), not final audio.
 * Buses: master → { music, sfx, ui }. Each has an independent volume; master/mute are global.
 */
export type SfxName =
  | 'hover' | 'click' | 'nav' | 'back' | 'select' | 'deselect' | 'energy' | 'reveal-1' | 'reveal-2' | 'reveal-3' | 'reveal-4' | 'reveal-5' | 'reveal-6'
  | 'impact' | 'ability' | 'block' | 'fury' | 'ko' | 'victory' | 'defeat' | 'whoosh' | 'enter' | 'coin' | 'bell';
export type MusicName = 'menu' | 'combat';

const CAPTIONS: Partial<Record<SfxName, string>> = {
  impact: '[impacto]', ability: '[habilidade ativada]', block: '[bloqueio metálico]', fury: '[rugido de fúria]', ko: '[nocaute]', victory: '[fanfarra de vitória]', defeat: '[tema de derrota]',
  bell: '[badalada]', energy: '[energia carregando]', 'reveal-5': '[revelação lendária]', 'reveal-6': '[revelação mítica]', enter: '[carta entra em cena]',
};
type CaptionFn = (text: string) => void;
let captionSink: CaptionFn | null = null;
export const onCaption = (fn: CaptionFn | null) => { captionSink = fn; };

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private busMusic!: GainNode; private busSfx!: GainNode; private busUi!: GainNode;
  private noise: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private musicName: MusicName | null = null;
  private nextBeat = 0; private beat = 0;

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.connect(ctx.destination);
    this.busMusic = ctx.createGain(); this.busSfx = ctx.createGain(); this.busUi = ctx.createGain();
    [this.busMusic, this.busSfx, this.busUi].forEach(b => b.connect(this.master));
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.applyVolumes();
    settingsStore.subscribe(() => { this.applyVolumes(); this.syncMusic(); });
    return ctx;
  }

  /** Must be called from a user gesture to unlock audio. */
  unlock() { const c = this.ensure(); if (c && c.state === 'suspended') void c.resume(); }

  private applyVolumes() {
    if (!this.ctx) return;
    const s = settingsStore.get(); const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.volume.master, t, 0.03);
    this.busMusic.gain.setTargetAtTime(s.volume.music * 0.5, t, 0.05);
    this.busSfx.gain.setTargetAtTime(s.volume.sfx, t, 0.03);
    this.busUi.gain.setTargetAtTime(s.volume.ui, t, 0.03);
  }

  private tone(o: { f: number; f2?: number; dur: number; type?: OscillatorType; gain?: number; at?: number; bus?: GainNode; attack?: number; lp?: number; detune?: number }) {
    const c = this.ctx!; const t0 = c.currentTime + (o.at ?? 0);
    const osc = c.createOscillator(); const g = c.createGain();
    osc.type = o.type ?? 'sine'; osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t0 + o.dur);
    if (o.detune) osc.detune.value = o.detune;
    const peak = o.gain ?? 0.2;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + (o.attack ?? 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    let node: AudioNode = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
    node.connect(g); g.connect(o.bus ?? this.busSfx);
    osc.start(t0); osc.stop(t0 + o.dur + 0.05);
  }
  private burst(o: { dur: number; gain?: number; at?: number; hp?: number; lp?: number; sweepTo?: number; bus?: GainNode }) {
    const c = this.ctx!; const t0 = c.currentTime + (o.at ?? 0);
    const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const f = c.createBiquadFilter(); f.type = o.hp ? 'highpass' : 'lowpass'; f.frequency.setValueAtTime(o.hp ?? o.lp ?? 800, t0);
    if (o.sweepTo) f.frequency.exponentialRampToValueAtTime(o.sweepTo, t0 + o.dur);
    const g = c.createGain(); g.gain.setValueAtTime(o.gain ?? 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(f); f.connect(g); g.connect(o.bus ?? this.busSfx); src.start(t0); src.stop(t0 + o.dur + 0.05);
  }

  sfx(name: SfxName) {
    const s = settingsStore.get();
    if (s.captions && CAPTIONS[name] && captionSink) captionSink(CAPTIONS[name]!);
    const c = this.ensure(); if (!c || c.state !== 'running' || s.muted) return;
    const ui = this.busUi;
    switch (name) {
      case 'hover': this.tone({ f: 1400, f2: 1800, dur: 0.04, gain: 0.05, bus: ui }); break;
      case 'click': this.tone({ f: 520, f2: 760, dur: 0.07, type: 'triangle', gain: 0.16, bus: ui }); break;
      case 'nav': this.burst({ dur: 0.22, hp: 400, sweepTo: 3000, gain: 0.07, bus: ui }); this.tone({ f: 330, f2: 495, dur: 0.12, type: 'triangle', gain: 0.09, bus: ui }); break;
      case 'back': this.tone({ f: 600, f2: 360, dur: 0.1, type: 'triangle', gain: 0.12, bus: ui }); break;
      case 'select': this.tone({ f: 440, dur: 0.1, type: 'triangle', gain: 0.18 }); this.tone({ f: 660, dur: 0.14, type: 'triangle', gain: 0.14, at: 0.05 }); break;
      case 'deselect': this.tone({ f: 500, f2: 300, dur: 0.1, type: 'triangle', gain: 0.12 }); break;
      case 'energy': this.tone({ f: 120, f2: 720, dur: 0.7, type: 'sawtooth', gain: 0.1, lp: 1800, attack: 0.1 }); this.tone({ f: 240, f2: 1440, dur: 0.7, type: 'sine', gain: 0.07, attack: 0.2 }); break;
      case 'whoosh': this.burst({ dur: 0.35, lp: 400, sweepTo: 4000, gain: 0.16 }); break;
      case 'enter': this.burst({ dur: 0.3, hp: 300, sweepTo: 2000, gain: 0.1 }); this.tone({ f: 180, f2: 90, dur: 0.25, gain: 0.2 }); break;
      case 'impact': this.tone({ f: 160, f2: 38, dur: 0.45, gain: 0.5 }); this.burst({ dur: 0.25, lp: 3000, sweepTo: 200, gain: 0.35 }); break;
      case 'ability': [0, 0.06, 0.12, 0.18].forEach((d, i) => this.tone({ f: 600 * 2 ** (i / 3), dur: 0.35, type: 'sine', gain: 0.12, at: d, detune: i * 6 })); this.burst({ dur: 0.4, hp: 2500, gain: 0.05 }); break;
      case 'block': this.tone({ f: 420, f2: 380, dur: 0.3, type: 'square', gain: 0.12, lp: 2400 }); this.burst({ dur: 0.12, hp: 3000, gain: 0.2 }); this.tone({ f: 1260, dur: 0.4, gain: 0.07 }); break;
      case 'fury': this.tone({ f: 70, f2: 55, dur: 0.8, type: 'sawtooth', gain: 0.22, lp: 600, attack: 0.05 }); this.tone({ f: 140, f2: 420, dur: 0.6, type: 'sawtooth', gain: 0.1, lp: 1400, attack: 0.15 }); break;
      case 'ko': this.tone({ f: 300, f2: 40, dur: 0.9, type: 'sawtooth', gain: 0.18, lp: 900 }); this.burst({ dur: 0.7, lp: 2000, sweepTo: 100, gain: 0.25 }); break;
      case 'coin': this.tone({ f: 1318, dur: 0.08, type: 'square', gain: 0.07 }); this.tone({ f: 1760, dur: 0.18, type: 'square', gain: 0.07, at: 0.07 }); break;
      case 'victory': [523, 659, 784, 1047, 1318].forEach((f, i) => { this.tone({ f, dur: 0.5, type: 'triangle', gain: 0.18, at: i * 0.12 }); this.tone({ f: f / 2, dur: 0.5, type: 'sine', gain: 0.1, at: i * 0.12 }); }); break;
      // bell toll (original synthesis): inharmonic partials with long decay
      case 'bell': [[110, 0.32], [264, 0.16], [330, 0.1], [431, 0.07], [598, 0.05]].forEach(([f, g]) => this.tone({ f, dur: 2.6, type: 'sine', gain: g, lp: 3000 })); break;
      case 'defeat': [392, 349, 311, 262].forEach((f, i) => this.tone({ f, dur: 0.6, type: 'triangle', gain: 0.16, at: i * 0.2, lp: 1200 })); break;
      default: {
        if (name.startsWith('reveal-')) {
          const tier = Number(name.slice(7)); const root = 392;
          const intervals = [0, 4, 7, 12, 16, 19].slice(0, 2 + tier);
          intervals.forEach((st, i) => this.tone({ f: root * 2 ** (st / 12), dur: 0.5 + tier * 0.08, type: 'triangle', gain: 0.14, at: i * 0.07 }));
          if (tier >= 4) this.burst({ dur: 0.6, hp: 2000, gain: 0.08, at: 0.1 });
          if (tier >= 6) this.tone({ f: 98, f2: 49, dur: 1.2, gain: 0.4, at: 0.1 });
        }
      }
    }
  }

  /* ----- procedural music (original, generative) ----- */
  music(name: MusicName | null) {
    this.musicName = name; this.syncMusic();
  }
  private syncMusic() {
    const s = settingsStore.get();
    const want = this.musicName && s.musicOn && !s.muted;
    if (!want) { if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; } return; }
    const c = this.ensure(); if (!c) return;
    if (c.state === 'suspended') void c.resume();
    if (this.musicTimer) return;
    this.nextBeat = c.currentTime + 0.1; this.beat = 0;
    this.musicTimer = window.setInterval(() => this.schedule(), 120);
  }
  private schedule() {
    const c = this.ctx; if (!c || !this.musicName) return;
    const combat = this.musicName === 'combat'; const bpm = combat ? 128 : 72; const spb = 60 / bpm;
    while (this.nextBeat < c.currentTime + 0.4) {
      const b = this.beat; const bar = Math.floor(b / 4) % 4; const t = this.nextBeat - c.currentTime;
      const roots = combat ? [110, 87.3, 98, 82.4] : [110, 87.3, 130.8, 98];
      const r = roots[bar];
      if (!combat) {
        if (b % 4 === 0) { [1, 1.2, 1.5].forEach(m => this.tone({ f: r * m * 2, dur: spb * 4.2, type: 'sine', gain: 0.07, at: t, attack: 0.6, bus: this.busMusic, lp: 1400, detune: m * 3 })); this.tone({ f: r / 2, dur: spb * 4, gain: 0.12, at: t, attack: 0.3, bus: this.busMusic }); }
        if (b % 2 === 1) this.tone({ f: r * 4 * [1, 1.5, 1.2, 1.78][b % 4], dur: spb * 1.5, type: 'triangle', gain: 0.03, at: t, bus: this.busMusic });
      } else {
        this.tone({ f: r, dur: spb * 0.45, type: 'sawtooth', gain: 0.07, at: t, bus: this.busMusic, lp: 700 });
        if (b % 4 === 0 || b % 4 === 2) this.tone({ f: 90, f2: 40, dur: 0.2, gain: 0.3, at: t, bus: this.busMusic });
        if (b % 4 === 1 || b % 4 === 3) this.burst({ dur: 0.07, hp: 6000, gain: 0.05, at: t, bus: this.busMusic });
        if (b % 8 === 6) this.tone({ f: r * 4, dur: spb * 0.9, type: 'square', gain: 0.025, at: t, bus: this.busMusic, lp: 2200 });
      }
      this.nextBeat += spb; this.beat++;
    }
  }
}
export const audio = new AudioEngine();
