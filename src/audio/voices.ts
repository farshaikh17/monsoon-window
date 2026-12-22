import { STATIONS, routeOf } from '../journey/stations';
import type { CompartmentState } from '../types';

/** Every recording is generated speech, made for this train. See CREDITS.md. */
const files = import.meta.glob<string>('../assets/voices/*.mp3', { eager: true, query: '?url', import: 'default' });
export const CLIPS: Record<string, string> = Object.fromEntries(Object.entries(files).map(([k, v]) => [k.split('/').pop()!.slice(0, -4), v]));

/** What is sold on each railway, and what one station is known for. */
const TRAY: Record<string, string[]> = {
  konkan: ['vada', 'samosa', 'paani'], nilgiri: ['kaapi', 'idli', 'mungfali'], pamban: ['kaapi', 'idli', 'mungfali', 'paani'], desert: ['kachori', 'paani', 'samosa'], kashmir: ['kahwa', 'kahwa', 'samosa'],
  rajdhani: ['samosa', 'paani', 'mungfali'], ganga: ['samosa', 'mungfali', 'paani'], darjeeling: ['momo', 'momo', 'samosa'], deccan: ['vada', 'samosa', 'chikki'],
};
const SPECIAL: Record<string, string[]> = { Mathura: ['peda'], Kota: ['kachori'], Ratlam: ['kachori'], Vadodara: ['fafda'], Surat: ['fafda'], Borivali: ['vada'], 'Mumbai Central': ['vada'], Howrah: ['jhalmuri', 'mishti'], Barddhaman: ['mishti', 'jhalmuri'], Asansol: ['jhalmuri'], Varanasi: ['paan'], Karjat: ['vada'], Khandala: ['chikki'], Lonavala: ['chikki'], Jodhpur: ['kachori'] };
const CHAI = ['chai1', 'chai3', 'chai2'];
/** The order of the calls on a platform: chai first, always, and every other time after that. */
export function callFor(station: number, n: number): string {
  if (n % 2 === 0) { const chai = routeOf(station).id === 'pamban' && n > 0 ? 'kaapi' : CHAI[(n / 2) % 3]; return chai; }
  const list = [...(SPECIAL[STATIONS[station].name] ?? []), ...TRAY[routeOf(station).id]]; return list[((n - 1) / 2) % list.length];
}
/** Seconds between one call and the next. A long break is left mostly in peace. */
export const callGap = (n: number) => [9, 13, 19, 28, 45][n] ?? 75;
export const announcement = (station: number) => `s${String(station).padStart(2, '0')}`;

interface Say { after?: number; gain?: number; pan?: number; panTo?: number; rate?: number; to?: AudioNode }

/** A clip packed into the page is read in place: some hosts do not let a page fetch from itself. */
const bytes = async (url: string): Promise<ArrayBuffer> => (url.startsWith('data:') ? Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer : (await fetch(url)).arrayBuffer());

export class Voices {
  private out: GainNode; private platform: GainNode; private aisle: GainNode; private speaker: AudioNode; private crowd: GainNode; private crowded = false;
  private kept = new Map<string, Promise<AudioBuffer | null>>(); private speaking: AudioBufferSourceNode[] = []; private turn = 0;
  private calls = 0; private nextCall = Infinity; private nextWalk = Infinity; private was = ''; private walks = 0;

  constructor(private ctx: AudioContext, inside: AudioNode, outside: AudioNode, hall: AudioNode) {
    const gain = (v: number, ...to: AudioNode[]) => { const g = ctx.createGain(); g.gain.value = v; to.forEach((n) => g.connect(n)); return g; };
    this.out = gain(1, inside); const over = gain(1, outside); this.platform = gain(1, over, gain(0.22, this.out)); this.aisle = gain(1, this.out); this.level = [this.out, over];
    this.platform.connect(gain(0.16, hall)); this.crowd = gain(0, over, gain(0.12, this.out));
    // A platform loudspeaker: no bass, no air, a little torn, and heard twice.
    const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), peak = ctx.createBiquadFilter(), echo = ctx.createDelay(0.5), curve = new Float32Array(513), horn = ctx.createWaveShaper();
    for (let i = 0; i < 513; i++) curve[i] = Math.tanh((i / 256 - 1) * 2.2) / 1.1; horn.curve = curve; hp.type = 'highpass'; hp.frequency.value = 430; lp.type = 'lowpass'; lp.frequency.value = 3300; peak.type = 'peaking'; peak.frequency.value = 1500; peak.gain.value = 5; echo.delayTime.value = 0.19;
    hp.connect(horn); horn.connect(peak); peak.connect(lp); const pa = gain(0.42, this.platform, gain(0.5, hall)); lp.connect(pa); lp.connect(echo); echo.connect(gain(0.16, this.platform)); this.speaker = hp;
  }
  private level: GainNode[];

  /** Each clip is fetched once. With no connection, it is asked for again after a minute. */
  private load(name: string): Promise<AudioBuffer | null> {
    let p = this.kept.get(name);
    if (!p) { p = bytes(CLIPS[name]).then((b) => this.ctx.decodeAudioData(b)).catch(() => { setTimeout(() => this.kept.delete(name), 60000); return null; }); this.kept.set(name, p); }
    return p;
  }
  private async say(name: string, { after = 0, gain = 1, pan = 0, panTo = pan, rate = 1, to = this.platform }: Say = {}): Promise<number> {
    const b = await this.load(name), c = this.ctx; if (!b || c.state !== 'running') return 0;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), at = c.currentTime + after, len = b.duration / rate; s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; p.pan.setValueAtTime(pan, at); p.pan.linearRampToValueAtTime(panTo, at + len); s.connect(g); g.connect(p); p.connect(to); s.start(at);
    this.speaking.push(s); s.onended = () => { this.speaking = this.speaking.filter((q) => q !== s); }; return after + len;
  }
  /** Stops whoever is talking, as when you walk to another platform. */
  hush() { this.turn++; this.speaking.forEach((s) => { try { s.stop(); } catch { /* not started yet */ } }); this.speaking = []; }

  /** "Your attention please", and the name of the station. */
  async announce(station: number, wait: number) {
    const id = ++this.turn, name = announcement(station); if (this.quiet || !CLIPS[name]) return; void this.load(name);
    await new Promise((r) => setTimeout(r, wait * 1000)); if (id !== this.turn || this.quiet) return;
    const t = await this.say('attention', { to: this.speaker }); if (id === this.turn) await this.say(name, { after: t + 0.2, to: this.speaker }); this.kept.delete(name);
  }
  leaving() { if (!this.quiet) void this.say('leaving', { to: this.speaker }); }
  /** One call from the seller at your window. */
  call(station: number) { void this.say(callFor(station, 0), { gain: 0.8, pan: -0.3, panTo: 0.1 }); }

  private quiet = false;
  /** `near` is how close the platform is, 0 to 1. Called a few times a second. */
  tick(s: CompartmentState, near: number) {
    const now = this.ctx.currentTime, v = s.mix.voice; this.quiet = s.zen || s.muted || v <= 0;
    this.level.forEach((g) => g.gain.setTargetAtTime(s.zen ? 0 : v / 0.7, now, 0.4));
    const small = /^(nilgiri|darjeeling)$/.test(routeOf(s.stationIndex).id); this.crowd.gain.setTargetAtTime(near * (small ? 0.16 : 0.34) * (s.time === 'night' ? 0.6 : 1), now, 0.7);
    if (near > 0 && !this.quiet && !this.crowded) { this.crowded = true; void this.load('crowd').then((b) => { if (!b) { this.crowded = false; return; } const q = this.ctx.createBufferSource(); q.buffer = b; q.loop = true; q.loopStart = 0.2; q.loopEnd = b.duration - 0.2; q.connect(this.crowd); q.start(0, Math.random() * 10); }); }
    const where = `${s.phase}${s.stationIndex}`; if (where !== this.was) { // the seller sets out as the train stops
      this.was = where; this.calls = 0; this.nextCall = s.phase === 'station' ? now + 5.5 : Infinity; this.nextWalk = s.phase === 'riding' ? now + 45 + Math.random() * 25 : Infinity; this.walks = 0; }
    if (this.quiet) return;
    if (now > this.nextCall) { const n = this.calls++, close = n === 0, side = Math.random() * 1.4 - 0.7; this.nextCall = now + callGap(n) * (0.85 + Math.random() * 0.4); void this.say(callFor(s.stationIndex, n), { gain: close ? 0.62 : 0.16 + Math.random() * 0.34, pan: close ? -0.75 : side, panTo: close ? 0 : side + 0.2, rate: 0.96 + Math.random() * 0.08 }); }
    if (now > this.nextWalk) { // a vendor comes down the coach, passes, and is gone for a good while
      this.nextWalk = now + 320 + Math.random() * 200; const first = this.walks++ * 2, rate = 0.97 + Math.random() * 0.06; [[0, 0.1, -0.9, -0.7], [6.5, 0.26, -0.3, 0], [13.5, 0.08, 0.7, 0.9]].forEach(([after, gain, pan, panTo], i) => void this.say(callFor(s.stationIndex, i === 1 ? first + 1 : first), { after, gain, pan, panTo, rate, to: this.aisle })); }
  }
}
