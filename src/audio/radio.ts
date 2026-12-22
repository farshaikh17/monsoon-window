import type { TimeOfDay } from '../types';
import { answer, phrase, RAGAS } from './raga';

const SA = 138.6;

/** A plucked string as a sum of partials. With jawari the brightness blooms after the pluck, as on a tanpura. */
function string(ctx: BaseAudioContext, f: number, seconds: number, partials: number, jawari: boolean): AudioBuffer {
  const sr = ctx.sampleRate, n = Math.floor(sr * seconds), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
  for (let p = 1; p <= partials; p++) {
    const hz = f * p * (1 + p * p * (jawari ? 0.000012 : 0.00006)); if (hz > 7000) break;
    const w = (2 * Math.PI * hz) / sr, k = 2 * Math.cos(w); let a = 0, c = Math.sin(w);
    const amp = (jawari ? 0.1 / Math.pow(p, 0.55) : 0.3 / Math.pow(p, 1.25)), bloom = jawari ? 0.04 + p * 0.055 : 0.002, decay = jawari ? 2.6 / (1 + p * 0.05) : 1.1 / (1 + p * 0.5);
    let up = 0, dn = 1; const ku = 1 - Math.exp(-1 / (sr * bloom)), kd = Math.exp(-1 / (sr * decay));
    for (let i = 0; i < n; i++) { up += (1 - up) * ku; dn *= kd; d[i] += a * amp * up * dn; const nx = k * c - a; a = c; c = nx; }
  }
  for (let i = 0; i < 2000; i++) d[n - 1 - i] *= i / 2000;
  return b;
}

/** The little set on the ledge: tanpura, flute and santoor, made up as it goes along. */
export class Radio {
  readonly level: GainNode; private voice: GainNode; private room: GainNode;
  private pa: AudioBuffer; private sa: AudioBuffer; private bell: AudioBuffer; private wave: PeriodicWave;
  private nextPluck = 0; private pluckN = 0; private nextPhrase = 0; private turn = 0; private on = false;

  constructor(private ctx: AudioContext, out: AudioNode, private breath: AudioBuffer, impulse: AudioBuffer) {
    this.level = ctx.createGain(); this.level.gain.value = 0; this.level.connect(out);
    // A small speaker: no deep bass, soft on top, a little honk in the middle.
    const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), mid = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 130; lp.type = 'lowpass'; lp.frequency.value = 4600; mid.type = 'peaking'; mid.frequency.value = 1100; mid.gain.value = 2.5; hp.connect(mid); mid.connect(lp); lp.connect(this.level);
    this.voice = ctx.createGain(); this.voice.connect(hp);
    const verb = ctx.createConvolver(); verb.buffer = impulse; this.room = ctx.createGain(); this.room.gain.value = 0.5; this.voice.connect(this.room); this.room.connect(verb); verb.connect(hp);
    this.pa = string(ctx, SA * 0.75, 6, 26, true); this.sa = string(ctx, SA, 6, 24, true); this.bell = string(ctx, SA * 2, 2.6, 12, false);
    this.wave = ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.22, 0.1, 0.03]));
  }

  setOn(on: boolean, volume: number) {
    const t = this.ctx.currentTime; if (on && !this.on) { this.nextPluck = t + 0.15; this.nextPhrase = t + 3.2; this.pluckN = 0; }
    this.on = on; this.level.gain.setTargetAtTime(on ? volume : 0, t, on ? 0.5 : 0.12);
  }

  schedule(t: number, ahead: number, time: TimeOfDay) {
    if (!this.on) return; if (this.nextPluck < t) this.nextPluck = t + 0.02; if (this.nextPhrase < t) this.nextPhrase = t + 0.3;
    // Pa, Sa, Sa, low Sa, round and round. Malkauns has no Pa, so Ma takes its place.
    while (this.nextPluck < t + ahead) {
      const n = this.pluckN++ % 4, ma = time === 'night'; this.pluck(n === 0 ? this.pa : this.sa, this.nextPluck, n === 0 ? (ma ? 1.3348 / 1.5 : 1) : n === 3 ? 0.5 : 1, 0.34, n % 2 ? 0.25 : -0.25);
      this.nextPluck += n === 3 ? 1.75 : 1.12;
    }
    while (this.nextPhrase < t + ahead) {
      const r = RAGAS[time], santoor = this.turn++ % 3 === 2, notes = santoor ? answer(r, Math.random) : phrase(r, Math.random), end = notes[notes.length - 1];
      if (santoor) notes.forEach((n, i) => this.pluck(this.bell, this.nextPhrase + n.at, Math.pow(2, (n.semi - 12) / 12), 0.2 + (i % 2) * 0.06, 0.35)); else this.flute(notes, this.nextPhrase);
      this.nextPhrase += end.at + end.len + (santoor ? 0.6 : 1.6) + Math.random() * 3.2;
    }
  }

  private pluck(b: AudioBuffer, at: number, rate: number, level: number, pan: number) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = level * (0.85 + Math.random() * 0.3); p.pan.value = pan; s.connect(g); g.connect(p); p.connect(this.voice); s.start(at);
  }

  private flute(notes: { semi: number; at: number; len: number }[], at: number) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), hz = (s: number) => SA * 2 * Math.pow(2, s / 12), last = notes[notes.length - 1], end = at + last.at + last.len;
    o.setPeriodicWave(this.wave); o.frequency.setValueAtTime(hz(notes[0].semi) * 0.97, at); g.gain.setValueAtTime(0, at);
    const lfo = c.createOscillator(), depth = c.createGain(); lfo.frequency.value = 4.9; depth.gain.setValueAtTime(0, at); lfo.connect(depth); depth.connect(o.detune);
    const air = c.createBufferSource(), band = c.createBiquadFilter(), ag = c.createGain(); air.buffer = this.breath; air.loop = true; band.type = 'bandpass'; band.Q.value = 5; band.frequency.setValueAtTime(hz(notes[0].semi) * 2, at); ag.gain.value = 0.55; air.connect(band); band.connect(ag); ag.connect(g);
    for (const n of notes) {
      const t = at + n.at, long = n.len > 1.2; // glide into each note, as a finger rolls off a hole
      o.frequency.setTargetAtTime(hz(n.semi), t, long ? 0.075 : 0.035); band.frequency.setTargetAtTime(hz(n.semi) * 2, t, 0.05);
      g.gain.setTargetAtTime(long ? 0.21 : 0.16, t, 0.07); if (long) { depth.gain.setTargetAtTime(17, t + 0.45, 0.35); depth.gain.setTargetAtTime(0, t + n.len - 0.12, 0.05); } else g.gain.setTargetAtTime(0.115, t + n.len * 0.7, 0.04);
    }
    g.gain.setTargetAtTime(0, end - 0.55, 0.2); o.connect(g); g.connect(this.voice);
    for (const s of [o, lfo, air]) { s.start(at); s.stop(end + 0.8); }
  }
}
