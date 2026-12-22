import type { CompartmentState } from '../types';
import type { Line } from '../journey/world';
import { calculateLampHumGain, calculateWindowFilterCutoff, jointInterval } from './mapping';
import { createBrownNoiseBuffer, createPatterBuffer, createPinkNoiseBuffer, createTunnelImpulse, LOOP_FADE } from './noise';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private outside!: GainNode; private inside!: GainNode; private muffle!: BiquadFilterNode; private tunnelSend!: GainNode;
  private rain!: GainNode; private patter!: GainNode; private rumble!: GainNode; private roar!: GainNode; private hum!: GainNode;
  private brown!: AudioBuffer; private pink!: AudioBuffer;
  private nextJoint = 0; private nextFrog = 0; private state: CompartmentState | null = null;

  constructor(private line: Line) {}

  async init(): Promise<boolean> {
    if (this.ctx) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return true; }
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctor(); void ctx.resume();
      const gain = (v: number, to: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.connect(ctx.destination);
      this.master = gain(0, comp);
      this.inside = gain(1, this.master);
      this.muffle = ctx.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 650; this.muffle.connect(this.master);
      this.outside = gain(1, this.muffle);
      const verb = ctx.createConvolver(); verb.buffer = createTunnelImpulse(ctx); verb.connect(this.muffle);
      this.tunnelSend = gain(0, verb);
      this.pink = createPinkNoiseBuffer(ctx); this.brown = createBrownNoiseBuffer(ctx);
      const loop = (b: AudioBuffer, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = b.duration - LOOP_FADE; s.playbackRate.value = rate; s.start(); return s; };
      const filter = (type: BiquadFilterType, f: number, to: AudioNode, q = 0.7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
      this.rain = gain(0.5, this.outside); loop(this.pink).connect(filter('highpass', 320, this.rain));
      this.patter = gain(0.4, this.inside); loop(createPatterBuffer(ctx)).connect(filter('lowpass', 3400, this.patter));
      this.rumble = gain(0, this.inside); loop(this.brown, 0.8).connect(filter('lowpass', 170, this.rumble));
      this.roar = gain(0, this.outside); loop(this.pink, 0.55).connect(filter('bandpass', 420, this.roar, 0.5)); this.roar.connect(this.tunnelSend);
      this.hum = gain(0, this.inside);
      for (const [f, a] of [[100, 1], [200, 0.35], [300, 0.15]]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(gain(a, this.hum)); o.start(); }
      this.ctx = ctx; this.nextJoint = ctx.currentTime + 0.4; this.nextFrog = ctx.currentTime + 2;
      window.setInterval(() => this.tick(), 60);
      return true;
    } catch (err) { console.warn('Sound could not start:', err); return false; }
  }

  updateState(state: CompartmentState) {
    this.state = state; if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(state.muted ? 0 : state.volume * state.volume * 1.5, t, 0.08);
    this.hum.gain.setTargetAtTime(calculateLampHumGain(state.lamp), t, 0.08);
  }

  /** Follows the train: called often, so sound and picture never drift apart. */
  private tick() {
    const c = this.ctx, s = this.state; if (!c || !s || c.state !== 'running') return;
    const t = c.currentTime, v = this.line.v, k = Math.min(1, v / 25), dark = this.line.tunnelDepth(), open = s.window === 'closed' ? 0 : s.window === 'half' ? 0.55 : 1;
    const to = (p: AudioParam, x: number, tc = 0.25) => p.setTargetAtTime(x, t, tc);
    to(this.muffle.frequency, calculateWindowFilterCutoff(s.window) * (dark > 0.5 ? 0.75 : 1), 0.16);
    to(this.rain.gain, (0.42 + open * 0.3) * (1 - dark * 0.93));
    to(this.patter.gain, (0.55 - open * 0.15) * (1 - dark));
    to(this.rumble.gain, k * 1.15 * (1 + dark * 0.5));
    to(this.roar.gain, k * (0.16 + open * 0.2) + dark * k * 0.7);
    to(this.tunnelSend.gain, dark * 0.9);
    // Background tabs only wake us about once a second, so look further ahead there.
    const ahead = document.hidden ? 2.2 : 0.25, gap = jointInterval(v);
    if (this.nextJoint < t) this.nextJoint = t + 0.02;
    while (Number.isFinite(gap) && this.nextJoint < t + ahead) {
      // Two axles of one bogie, then the two of the next coach's.
      const axle = 2.6 / v, bogie = 5.4 / v, level = 0.35 + k * 0.65;
      this.joint(this.nextJoint, level); this.joint(this.nextJoint + axle, level * 0.8);
      this.joint(this.nextJoint + bogie, level * 0.5); this.joint(this.nextJoint + bogie + axle, level * 0.42);
      this.nextJoint += gap;
    }
    if (v < 1.5 && s.time !== 'day' && t > this.nextFrog) { this.frog(t + 0.05); this.nextFrog = t + 0.35 + Math.random() * 1.7; }
  }

  private env(at: number, peak: number, attack: number, decay: number, to: AudioNode) {
    const g = this.ctx!.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay); g.connect(to); return g;
  }
  private burst(at: number, len: number, buf: AudioBuffer, type: BiquadFilterType, f: number, q: number, to: AudioNode) {
    const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = buf; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(to); s.start(at, Math.random() * 4, len); return b;
  }
  private tone(at: number, len: number, f: number, type: OscillatorType, to: AudioNode, f2 = f) {
    const o = this.ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, at + len); o.connect(to); o.start(at); o.stop(at + len + 0.05);
  }

  private joint(at: number, level: number) {
    const thump = this.env(at, 0.5 * level, 0.004, 0.12, this.inside); this.tone(at, 0.13, 92 + Math.random() * 8, 'sine', thump, 48);
    this.burst(at, 0.09, this.pink, 'bandpass', 620 + Math.random() * 90, 2.2, this.env(at, 0.85 * level, 0.002, 0.065, this.inside));
    const ring = this.env(at, 0.5 * level, 0.001, 0.05, this.outside); this.burst(at, 0.07, this.pink, 'bandpass', 2300, 3, ring); ring.connect(this.tunnelSend);
  }
  private frog(at: number) {
    const f = 520 + Math.random() * 900, n = 2 + Math.floor(Math.random() * 4), pan = this.ctx!.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(this.outside);
    for (let i = 0; i < n; i++) this.tone(at + i * 0.085, 0.05, f, 'triangle', this.env(at + i * 0.085, 0.045, 0.008, 0.045, pan), f * 1.16);
  }

  thunder(delay: number) {
    const c = this.ctx; if (!c) return; const at = c.currentTime + delay, near = Math.max(0.35, 1.25 - delay * 0.22);
    const pan = c.createStereoPanner(); pan.pan.value = Math.random() * 1.2 - 0.6; pan.connect(this.master);
    for (let i = 0; i < 5; i++) { const w = at + i * (0.25 + Math.random() * 0.55), len = 1.6 + Math.random() * 2.4; this.burst(w, len + 0.4, this.brown, 'lowpass', 240 - i * 26, 0.6, this.env(w, near * (0.95 - i * 0.14), 0.06 + i * 0.07, len, pan)); }
  }
  /** The locomotive, some way up the train. */
  horn() {
    const c = this.ctx; if (!c) return; const t = c.currentTime + 0.05, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300; lp.connect(this.outside); lp.connect(this.tunnelSend);
    const direct = c.createGain(); direct.gain.value = 0.35; lp.connect(direct); direct.connect(this.inside);
    for (const [at, len] of [[t, 0.55], [t + 0.85, 1.9]]) for (const f of [311, 370, 466]) {
      const g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.075, at + 0.09); g.gain.setValueAtTime(0.075, at + len - 0.15); g.gain.linearRampToValueAtTime(0, at + len + 0.15); g.connect(lp);
      this.tone(at, len + 0.2, f, 'sawtooth', g); this.tone(at, len + 0.2, f * 1.006, 'square', g);
    }
  }
  /** Platform announcement bells, as the train comes to rest. */
  playChime() {
    if (!this.ctx) return; const t = this.ctx.currentTime + 0.1;
    [659.3, 523.3, 587.3, 392].forEach((f, i) => { for (const [m, a] of [[1, 0.2], [2.01, 0.07], [3.02, 0.03]]) this.tone(t + i * 0.52, 2.4, f * m, 'sine', this.env(t + i * 0.52, a, 0.006, 2.2 / m, this.master)); });
  }
  playPullClick() { this.tap(1900, 0.18); }
  chainPull() {
    if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < 5; i++) this.tap(2600 + Math.random() * 900, 0.08, i * 0.035);
    if (this.line.v > 3) { const e = this.env(t + 0.25, 0.32, 0.5, 3.2, this.inside); this.burst(t + 0.25, 3.6, this.pink, 'highpass', 2600, 0.5, e); }
  }
  sash() { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(t, 0.4, this.pink, 'bandpass', 900, 1.4, this.env(t, 0.5, 0.05, 0.3, this.inside)); this.tap(320, 0.35, 0.3); }
  sip() { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(t + 0.05, 0.5, this.pink, 'bandpass', 2800, 2.4, this.env(t + 0.05, 0.14, 0.24, 0.2, this.inside)); for (const f of [2380, 3910, 5620]) this.tone(t + 0.72, 0.3, f, 'sine', this.env(t + 0.72, 0.05, 0.001, 0.26, this.inside)); }
  private tap(f: number, level: number, delay = 0) { if (!this.ctx) return; const t = this.ctx.currentTime + delay; this.burst(t, 0.05, this.pink, 'bandpass', f, 3, this.env(t, level * 2.4, 0.001, 0.04, this.inside)); this.tone(t, 0.03, f * 0.5, 'triangle', this.env(t, level * 0.4, 0.001, 0.03, this.inside), f * 0.3); }
}
