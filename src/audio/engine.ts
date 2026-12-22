import type { CompartmentState } from '../types';
import type { Line, Meet } from '../journey/world';
import { calculateLampHumGain, calculateWindowFilterCutoff, jointInterval } from './mapping';
import { Voices } from './voices';
import { Radio } from './radio';
import { createBrownNoiseBuffer, createPatterBuffer, createPinkNoiseBuffer, createTunnelImpulse, LOOP_FADE } from './noise';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private outside!: GainNode; private inside!: GainNode; private muffle!: BiquadFilterNode; private tunnelSend!: GainNode;
  private rain!: GainNode; private patter!: GainNode; private rumble!: GainNode; private roar!: GainNode; private hum!: GainNode; private trainIn!: GainNode; private trainOut!: GainNode; private radio!: Radio;
  private dusk!: GainNode; private voices!: Voices; private brown!: AudioBuffer; private pink!: AudioBuffer;
  private nextJoint = 0; private nextFrog = 0; private nextBird = 0; private nextCricket = 0; private state: CompartmentState | null = null;

  /** The train on the other track, if there is one. */
  meet: Meet | null = null; private passing!: GainNode; private sea!: GainNode; private wind!: GainNode; private windTone!: BiquadFilterNode; private bell!: GainNode; private bellPan!: StereoPannerNode; private nextBell = 0; private nextClack = 0;

  constructor(private line: Line) {}

  async init(): Promise<boolean> {
    if (this.ctx) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return true; }
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctor(); void ctx.resume();
      const gain = (v: number, to: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; 
      // Whatever the sliders say, the peaks round off below full scale instead of breaking up.
      const half = ctx.createGain(), soft = ctx.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) curve[i] = 0.96 * Math.tanh((i / 1024 - 1) * 2);
      half.gain.value = 0.5; soft.curve = curve; soft.oversample = '2x'; comp.connect(half); half.connect(soft); soft.connect(ctx.destination);
      this.dusk = gain(1, comp); this.master = gain(0, this.dusk);
      this.inside = gain(1, this.master);
      this.muffle = ctx.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 650; this.muffle.connect(this.master);
      this.outside = gain(1, this.muffle);
      this.trainIn = gain(1, this.inside); this.trainOut = gain(1, this.outside);
      const verb = ctx.createConvolver(); verb.buffer = createTunnelImpulse(ctx); verb.connect(this.muffle);
      this.tunnelSend = gain(0, verb);
      this.pink = createPinkNoiseBuffer(ctx); this.brown = createBrownNoiseBuffer(ctx);
      const loop = (b: AudioBuffer, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = b.duration - LOOP_FADE; s.playbackRate.value = rate; s.start(); return s; };
      const filter = (type: BiquadFilterType, f: number, to: AudioNode, q = 0.7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
      this.rain = gain(0.5, this.outside); loop(this.pink).connect(filter('highpass', 320, this.rain));
      this.patter = gain(0.4, this.inside); loop(createPatterBuffer(ctx)).connect(filter('lowpass', 3400, this.patter));
      this.rumble = gain(0, this.trainIn); loop(this.brown, 0.8).connect(filter('lowpass', 170, this.rumble));
      this.roar = gain(0, this.trainOut); loop(this.pink, 0.55).connect(filter('bandpass', 420, this.roar, 0.5)); this.roar.connect(this.tunnelSend);
      this.passing = gain(0, this.trainOut); loop(this.pink, 0.8).connect(filter('bandpass', 760, this.passing, 0.4)); loop(this.brown, 1.2).connect(filter('lowpass', 260, this.passing)); this.passing.connect(gain(0.35, this.inside));
      this.sea = gain(0, this.outside); loop(this.pink, 0.42).connect(filter('lowpass', 720, this.sea));
      this.wind = gain(0, this.outside); this.windTone = filter('bandpass', 420, this.wind, 1.1); loop(this.pink, 0.7).connect(this.windTone);
      this.bellPan = ctx.createStereoPanner(); this.bellPan.connect(this.outside); this.bell = gain(0, this.bellPan);
      this.hum = gain(0, this.inside);
      for (const [f, a] of [[100, 1], [200, 0.35], [300, 0.15]]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(gain(a, this.hum)); o.start(); }
      this.radio = new Radio(ctx, this.master, this.pink, createTunnelImpulse(ctx, 1.6));
      this.voices = new Voices(ctx, this.inside, this.outside, verb);
      // Phones treat this as music, so the ring switch does not silence it.
      const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (session) session.type = 'playback';
      this.ctx = ctx; this.nextJoint = ctx.currentTime + 0.4; this.nextFrog = ctx.currentTime + 2;
      window.setInterval(() => this.tick(), 60);
      return true;
    } catch (err) { console.warn('Sound could not start:', err); return false; }
  }

  /** After a phone call or a spell in the background, the sound comes back by itself. */
  revive() { if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed') void this.ctx.resume().catch(() => undefined); }

  updateState(state: CompartmentState) {
    this.state = state; if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(state.muted ? 0 : Math.pow(state.volume, 1.5) * 1.25, t, 0.08);
    this.radio.setOn(state.radio, state.mix.music * (state.zen ? 0.62 : 1.15));
    this.hum.gain.setTargetAtTime(calculateLampHumGain(state.lamp), t, 0.08);
  }

  /** Follows the train: called often, so sound and picture never drift apart. */
  private tick() {
    const c = this.ctx, s = this.state; if (!c || !s || c.state !== 'running') return;
    const t = c.currentTime, v = this.line.v, k = Math.min(1, v / 25), dark = this.line.tunnelDepth(), open = s.window === 'closed' ? 0 : s.window === 'half' ? 0.55 : 1;
    const to = (p: AudioParam, x: number, tc = 0.25) => p.setTargetAtTime(x, t, tc);
    to(this.muffle.frequency, calculateWindowFilterCutoff(s.window) * (dark > 0.5 ? 0.75 : 1), 0.16);
    const wet = (s.mix.rain / 0.8) * (({ easing: 0.42, steady: 1, downpour: 1.55 } as Record<string, number>)[s.rain] ?? 0), going = (s.mix.train / 0.7) * (s.zen ? 0.7 : 1);
    this.voices.tick(s, s.phase === 'riding' && v > 12 ? 0 : Math.max(0, ...this.line.stations.map((q) => 1 - Math.abs(q.x - this.line.x) / 95)));
    to(this.rain.gain, (0.42 + open * 0.3) * (1 - dark * 0.93) * wet, 0.6);
    to(this.patter.gain, (0.55 - open * 0.15) * (1 - dark) * wet, 0.6);
    to(this.trainIn.gain, going); to(this.trainOut.gain, going);
    to(this.rumble.gain, k * 1.15 * (1 + dark * 0.5));
    to(this.roar.gain, k * (0.16 + open * 0.2) + dark * k * 0.7);
    to(this.tunnelSend.gain, dark * 0.9);
    const near = this.meet?.near(this.line) ?? 0; to(this.passing.gain, near * near * 1.5, 0.07);
    if (near > 0.4 && t > this.nextClack) { this.joint(t + 0.02, near * 0.55); this.joint(t + 0.1, near * 0.45); this.nextClack = t + 0.3; }
    // Wind, which is all there is to hear when it is not raining.
    const land = this.line.leg.land, blow = s.rain === 'dust' ? 1 : s.rain === 'snow' ? 0.42 : land === 'desert' ? 0.32 : s.rain === 'bright' ? 0.24 : s.rain === 'clear' ? 0.14 : s.rain === 'fog' ? 0.08 : 0, gust = 0.55 + 0.3 * Math.sin(t * 0.31) + 0.15 * Math.sin(t * 0.83 + 2);
    to(this.wind.gain, blow * gust * (s.mix.rain / 0.8) * (0.5 + open * 0.5) * (1 - dark), 0.7); to(this.windTone.frequency, 300 + 340 * gust * (0.5 + blow), 0.7);
    // Waves come in and draw back.
    to(this.sea.gain, this.line.leg.land === 'coast' ? (0.34 + 0.3 * Math.pow(Math.sin(t * 0.42) * 0.5 + 0.5, 2) + 0.1 * Math.sin(t * 0.97)) * (this.line.onBridge() ? 1.2 : 0.8) : 0, 0.7);
    // The bell at a level crossing drops in pitch as it goes by.
    const g = this.line.crossings(this.line.x - 70, this.line.x + 110)[0];
    if (g !== undefined && v > 1 && !document.hidden && !s.zen) { const d = g - this.line.x; to(this.bell.gain, 0.5 / (1 + (d * d) / 420), 0.1); to(this.bellPan.pan, Math.max(-0.9, Math.min(0.9, d / 40)), 0.1); if (t > this.nextBell) { const f = 1180 * (1 + (0.075 * Math.max(-1, Math.min(1, d / 14)) * v) / 14); for (const [m, a] of [[1, 0.5], [2.4, 0.2], [3.9, 0.1]]) this.tone(t, 0.32, f * m, 'sine', this.env(t, a, 0.002, 0.28, this.bell)); this.nextBell = t + 0.34; } }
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
    this.radio.schedule(t, document.hidden ? 2.6 : 0.4, s.time);
    if (land !== 'desert' && s.rain !== 'snow' && s.rain !== 'bright' && s.rain !== 'dust' && (s.time === 'dawn' || (s.time === 'day' && (s.rain === 'easing' || s.rain === 'clear')))) { if (t > this.nextBird && dark < 0.1) { if (v < 9) this.koel(t + 0.1); this.nextBird = t + 9 + Math.random() * 16; } }
    if (s.time === 'night' && v < 7 && s.rain !== 'downpour' && s.rain !== 'snow' && s.rain !== 'bright' && s.rain !== 'dust' && t > this.nextCricket) { this.cricket(t + 0.05); this.nextCricket = t + 0.55 + Math.random() * 0.5; }
    if (v < 1.5 && s.time !== 'day' && wet > 0 && land !== 'desert' && t > this.nextFrog) { this.frog(t + 0.05); this.nextFrog = t + 0.35 + Math.random() * 1.7; }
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
    const thump = this.env(at, 0.5 * level, 0.004, 0.12, this.trainIn); this.tone(at, 0.13, 92 + Math.random() * 8, 'sine', thump, 48);
    this.burst(at, 0.09, this.pink, 'bandpass', 620 + Math.random() * 90, 2.2, this.env(at, 0.85 * level, 0.002, 0.065, this.trainIn));
    const ring = this.env(at, 0.5 * level, 0.001, 0.05, this.trainOut); this.burst(at, 0.07, this.pink, 'bandpass', 2300, 3, ring); ring.connect(this.tunnelSend);
  }
  private frog(at: number) {
    const f = 520 + Math.random() * 900, n = 2 + Math.floor(Math.random() * 4), pan = this.ctx!.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(this.outside);
    for (let i = 0; i < n; i++) this.tone(at + i * 0.085, 0.05, f, 'triangle', this.env(at + i * 0.085, 0.045, 0.008, 0.045, pan), f * 1.16);
  }

  /** The koel, whose rising call belongs to the first rains. */
  private koel(at: number) {
    const pan = this.ctx!.createStereoPanner(); pan.pan.value = Math.random() * 1.4 - 0.7; pan.connect(this.outside); const n = 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) { const w = at + i * 1.05, f = 780 * Math.pow(1.045, i), l = 0.05 + i * 0.008; this.tone(w, 0.16, f, 'sine', this.env(w, l * 0.7, 0.03, 0.13, pan), f * 1.08); this.tone(w + 0.2, 0.42, f * 1.12, 'sine', this.env(w + 0.2, l, 0.08, 0.36, pan), f * 1.55); }
  }
  private cricket(at: number) {
    const pan = this.ctx!.createStereoPanner(); pan.pan.value = Math.random() < 0.5 ? -0.6 : 0.5; pan.connect(this.outside); const f = 4100 + Math.random() * 260;
    for (let i = 0; i < 3; i++) this.tone(at + i * 0.055, 0.035, f, 'sine', this.env(at + i * 0.055, 0.02, 0.008, 0.028, pan));
  }
  /** The conductor's punch, and the station master's stamp. */
  punch() { this.tap(2700, 0.5); this.tap(1500, 0.4, 0.07); }
  stamp() { if (!this.ctx) return; const t = this.ctx.currentTime; this.tone(t, 0.16, 130, 'sine', this.env(t, 0.7, 0.003, 0.15, this.inside), 55); this.tap(700, 0.4); }
  knob() { this.tap(1300, 0.22); }

  thunder(delay: number) {
    const c = this.ctx; if (!c) return; const at = c.currentTime + delay, near = Math.max(0.35, 1.25 - delay * 0.22) * (this.state?.zen ? 0.22 : 1);
    const pan = c.createStereoPanner(); pan.pan.value = Math.random() * 1.2 - 0.6; pan.connect(this.master);
    for (let i = 0; i < 5; i++) { const w = at + i * (0.25 + Math.random() * 0.55), len = 1.6 + Math.random() * 2.4; this.burst(w, len + 0.4, this.brown, 'lowpass', 240 - i * 26, 0.6, this.env(w, near * (0.95 - i * 0.14), 0.06 + i * 0.07, len, pan)); }
  }
  /** The locomotive, some way up the train. */
  horn() {
    const c = this.ctx; if (!c || this.state?.zen) return; const t = c.currentTime + 0.05, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300; lp.connect(this.outside); lp.connect(this.tunnelSend);
    const direct = c.createGain(); direct.gain.value = 0.35; lp.connect(direct); direct.connect(this.inside);
    for (const [at, len] of [[t, 0.55], [t + 0.85, 1.9]]) for (const f of [311, 370, 466]) {
      const g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.075, at + 0.09); g.gain.setValueAtTime(0.075, at + len - 0.15); g.gain.linearRampToValueAtTime(0, at + len + 0.15); g.connect(lp);
      this.tone(at, len + 0.2, f, 'sawtooth', g); this.tone(at, len + 0.2, f * 1.006, 'square', g);
    }
  }
  /** Everything down to `level`, over `seconds`. */
  fade(level: number, seconds: number) { if (!this.ctx) return; const g = this.dusk.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(level, t + seconds); }
  /** Which station this is, over the loudspeakers. */
  announce(station: number, wait: number) { if (this.ctx) void this.voices.announce(station, wait); }
  /** No sound at all until the passenger sits down again. */
  quiet() { if (this.ctx?.state === 'running') void this.ctx.suspend(); }
  hush() { if (this.ctx) this.voices.hush(); }
  leaving() { if (this.ctx) this.voices.leaving(); }
  callChai(station: number) { if (this.ctx) this.voices.call(station); }
  /** Platform announcement bells, as the train comes to rest. */
  playChime() {
    if (!this.ctx || this.state?.zen) return; const t = this.ctx.currentTime + 0.1;
    [659.3, 523.3, 587.3, 392].forEach((f, i) => { for (const [m, a] of [[1, 0.2], [2.01, 0.07], [3.02, 0.03]]) this.tone(t + i * 0.52, 2.4, f * m, 'sine', this.env(t + i * 0.52, a, 0.006, 2.2 / m, this.master)); });
  }
  /** The other driver sounds the horn as the two trains meet, and it falls as it goes by. */
  meetHorn() {
    if (!this.ctx) return; const t = this.ctx.currentTime, pan = this.ctx.createStereoPanner(); pan.connect(this.trainOut); pan.pan.setValueAtTime(0.6, t); pan.pan.linearRampToValueAtTime(-0.8, t + 1.6);
    for (const f of [392, 494, 587]) { const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.12); g.gain.linearRampToValueAtTime(0, t + 1.9); g.connect(pan); this.tone(t, 1.9, f * 1.09, 'sawtooth', g, f * 0.88); }
  }
  /** Chai, poured from a height. */
  pour() { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(t, 2.1, this.pink, 'bandpass', 1500, 1.6, this.env(t, 0.16, 0.2, 1.9, this.inside)); for (let i = 0; i < 26; i++) { const w = t + 0.1 + i * 0.075; this.tone(w, 0.05, 420 + i * 26 + Math.random() * 120, 'sine', this.env(w, 0.05, 0.006, 0.05, this.inside), 620 + i * 34); } }
  shutter() { this.tap(3200, 0.24); this.tap(2100, 0.2, 0.09); }
  playPullClick() { this.tap(1900, 0.18); }
  chainPull() {
    if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < 5; i++) this.tap(2600 + Math.random() * 900, 0.08, i * 0.035);
    if (this.line.v > 3) { const e = this.env(t + 0.25, 0.32, 0.5, 3.2, this.inside); this.burst(t + 0.25, 3.6, this.pink, 'highpass', 2600, 0.5, e); }
  }
  sash() { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(t, 0.4, this.pink, 'bandpass', 900, 1.4, this.env(t, 0.5, 0.05, 0.3, this.inside)); this.tap(320, 0.35, 0.3); }
  sip() { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(t + 0.05, 0.5, this.pink, 'bandpass', 2800, 2.4, this.env(t + 0.05, 0.14, 0.24, 0.2, this.inside)); for (const f of [2380, 3910, 5620]) this.tone(t + 0.72, 0.3, f, 'sine', this.env(t + 0.72, 0.05, 0.001, 0.26, this.inside)); }
  private tap(f: number, level: number, delay = 0) { if (!this.ctx) return; const t = this.ctx.currentTime + delay; this.burst(t, 0.05, this.pink, 'bandpass', f, 3, this.env(t, level * 2.4, 0.001, 0.04, this.inside)); this.tone(t, 0.03, f * 0.5, 'triangle', this.env(t, level * 0.4, 0.001, 0.03, this.inside), f * 0.3); }
}
