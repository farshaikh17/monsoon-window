import type { CompartmentState, RainLevel, TimeOfDay } from '../types';
import { trainFor, trainOf, type Train, type TrainId } from '../journey/trains';
import { STATIONS, nextStationIndex, routeOf, scriptOf, type Land } from '../journey/stations';
import { Line, Meet } from '../journey/world';
import { buildAtlas, paintBoard, Atlas } from './atlas';
import { Layout, layoutRoom, paintChai, paintCurtain, paintProps, paintRoom, Rect } from './room';
import { collectScenery, FOCAL, hasWires, PLATFORM_HALF } from './scenery';
import { LEVELS, Pace } from './pace';
import { BACK_FS, FULL_VS, PROP_FS, PROP_VS, RAIN_FS, ROOM_FS, SPRITE_FS, SPRITE_VS, WET_FS, WORLD_FS } from './shaders';

type V3 = [number, number, number];
interface Mood { top: V3; hor: V3; fog: V3; light: V3; night: number; glow: number; density: number; mist: number }
const MOODS: Record<TimeOfDay, Mood> = {
  dawn: { top: [0.34, 0.42, 0.55], hor: [1.02, 0.80, 0.62], fog: [0.80, 0.74, 0.70], light: [0.90, 0.82, 0.78], night: 0.1, glow: 0.4, density: 0.0050, mist: 0.95 },
  day: { top: [0.32, 0.41, 0.46], hor: [0.86, 0.92, 0.88], fog: [0.68, 0.78, 0.75], light: [1.06, 1.08, 0.98], night: 0, glow: 0.1, density: 0.0034, mist: 0.5 },
  dusk: { top: [0.17, 0.19, 0.34], hor: [0.92, 0.56, 0.42], fog: [0.50, 0.39, 0.44], light: [0.60, 0.47, 0.50], night: 0.45, glow: 0.75, density: 0.0042, mist: 0.5 },
  night: { top: [0.05, 0.075, 0.14], hor: [0.24, 0.33, 0.44], fog: [0.12, 0.18, 0.25], light: [0.33, 0.41, 0.56], night: 1, glow: 1, density: 0.0055, mist: 0.32 },
};
/** How each kind of weather is drawn. */
interface Weather { rain: number; cloud: number; brk: number; light: number; clear: number; veil: number; wet: number; lying: number; snow: number; dust: number; damp: number }
const W = (rain: number, cloud: number, brk: number, light: number, more: Partial<Weather> = {}): Weather => ({ rain, cloud, brk, light, clear: 0, veil: 0, wet: 1, lying: 0, snow: 0, dust: 0, damp: 1, ...more });
const WEATHER: Record<RainLevel, Weather> = {
  easing: W(0.28, 0.1, 1, 1.1), steady: W(0.72, 0.5, 0, 1), downpour: W(1.25, 1, 0, 0.84),
  clear: W(0, 0, 0, 1, { clear: 1, wet: 0, damp: 0 }), fog: W(0, 0.4, 0, 1, { veil: 1, wet: 0.3, damp: 0.45 }),
  snow: W(0, 0.55, 0, 1, { veil: 0.34, wet: 0, lying: 1, snow: 1, damp: 0.12 }), bright: W(0, 0, 0, 1, { clear: 1, wet: 0, lying: 1, damp: 0 }), dust: W(0, 0.3, 0, 1, { veil: 0.62, wet: 0, dust: 1, damp: 0 }),
};
const CLEAR: Record<TimeOfDay, Partial<Mood>> = {
  dawn: { top: [0.24, 0.38, 0.62], hor: [1.06, 0.78, 0.56], fog: [0.84, 0.74, 0.68], light: [1.02, 0.86, 0.72], density: 0.0026, mist: 0.6 },
  day: { top: [0.13, 0.33, 0.62], hor: [0.76, 0.89, 0.97], fog: [0.70, 0.82, 0.90], light: [1.17, 1.12, 1.0], density: 0.0014, mist: 0.1 },
  dusk: { top: [0.15, 0.20, 0.42], hor: [1.06, 0.60, 0.36], fog: [0.66, 0.46, 0.42], light: [0.86, 0.62, 0.50], density: 0.0022, mist: 0.25 },
  night: { top: [0.018, 0.034, 0.09], hor: [0.10, 0.17, 0.29], fog: [0.07, 0.115, 0.19], light: [0.32, 0.40, 0.58], density: 0.0026, mist: 0.12 },
};
/** The light of an hour, changed by the weather and the country. */
function moodOf(time: TimeOfDay, w: RainLevel, land: Land): Mood {
  const b = MOODS[time], m: Mood = w === 'clear' || w === 'bright' ? { ...b, ...CLEAR[time] } : { ...b }, grey = (v: V3, k: number, t: V3): V3 => { const l = (v[0] + v[1] + v[2]) / 3; return [mixN(v[0], l * t[0], k), mixN(v[1], l * t[1], k), mixN(v[2], l * t[2], k)]; };
  if (land === 'desert' && w === 'clear') { m.fog = mixV(m.fog, [m.light[0] * 0.80, m.light[1] * 0.68, m.light[2] * 0.54], 0.55); m.hor = mixV(m.hor, [m.hor[0] * 1.08, m.hor[1] * 0.96, m.hor[2] * 0.82], 0.7); m.mist = 0; }
  if (w === 'fog') { m.fog = grey(b.fog, 0.6, [1.0, 1.02, 1.04]); m.hor = mixV(b.hor, m.fog, 0.8); m.top = mixV(b.top, m.fog, 0.82); m.density = 0.021; m.mist = 1.5; m.light = mixV(b.light, grey(b.light, 1, [0.9, 0.92, 0.95]), 0.6); }
  if (w === 'snow') { m.fog = grey(b.fog, 0.7, [1.06, 1.1, 1.17]); m.hor = mixV(b.hor, m.fog, 0.55); m.top = mixV(b.top, m.fog, 0.5); m.density = 0.0062; m.mist = 0.3; m.light = grey(b.light, 0.6, [0.96, 1.0, 1.08]); }
  if (w === 'bright') { m.light = mixV(m.light, [m.light[0] * 0.97, m.light[1], m.light[2] * 1.1], 0.8); m.mist = 0.2; }
  if (w === 'dust') { const l = (b.light[0] + b.light[1] + b.light[2]) / 3; m.fog = [l * 0.86, l * 0.65, l * 0.42]; m.hor = mixV(b.hor, m.fog, 0.8); m.top = mixV(b.top, m.fog, 0.62); m.light = [l * 1.02, l * 0.86, l * 0.66]; m.density = 0.011; m.mist = 0; }
  return m;
}
/** Kashmir's boards need a typeface the others do not, so it is fetched only on the way there. */
const FACES: Record<string, string> = { ur: '"Noto Nastaliq Urdu"', bn: '"Hind Siliguri"', ta: 'Catamaran' };
export const boardFonts = (i: number) => { const R = routeOf(i), need = STATIONS.slice(R.first, R.end).filter((s) => FACES[scriptOf(s.local)]); return Promise.race([Promise.all(need.slice(0, 1).map((s) => document.fonts.load(`700 40px ${FACES[scriptOf(s.local)]}`, need.map((q) => q.local).join('')))), new Promise((r) => setTimeout(r, 3000))]); };
const PAD = 8, SHEET = 2560;
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
const mixV = (a: V3, b: V3, t: number): V3 => [mixN(a[0], b[0], t), mixN(a[1], b[1], t), mixN(a[2], b[2], t)];

class Program {
  readonly p: WebGLProgram;
  private parts: WebGLShader[] = [];
  private u = new Map<string, WebGLUniformLocation | null>();
  constructor(private gl: WebGL2RenderingContext, vs: string, fs: string) {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      gl.attachShader(p, s); this.parts.push(s);
    }
    ['a', 'iPos', 'iUv', 'iMisc'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); this.p = p;
  }
  /** Asking before the driver has finished would hold up the whole page. */
  done(ext: { COMPLETION_STATUS_KHR: number } | null) { return !ext || this.gl.isContextLost() || !!this.gl.getProgramParameter(this.p, ext.COMPLETION_STATUS_KHR); }
  check() { const gl = this.gl; if (!gl.getProgramParameter(this.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(this.parts.map((s) => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(this.p) || 'shader'); }
  use() { this.gl.useProgram(this.p); return this; }
  set(name: string, ...v: number[]) {
    if (!this.u.has(name)) this.u.set(name, this.gl.getUniformLocation(this.p, name));
    const l = this.u.get(name)!, g = this.gl;
    if (v.length === 1) g.uniform1f(l, v[0]); else if (v.length === 2) g.uniform2f(l, v[0], v[1]); else if (v.length === 3) g.uniform3f(l, v[0], v[1], v[2]); else g.uniform4f(l, v[0], v[1], v[2], v[3]);
    return this;
  }
  tex(name: string, unit: number, t: WebGLTexture) {
    const g = this.gl; g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(g.getUniformLocation(this.p, name), unit); return this;
  }
}

export class SceneRenderer {
  readonly canvas = document.createElement('canvas');
  layout!: Layout;
  onLayout: (l: Layout) => void = () => {};
  onView: (v: { x: number; y: number; z: number }) => void = () => {};
  onLightning: (delay: number) => void = () => {};
  /** Sash position now, 0 closed to 1 open. The pointer can hold it. */
  sash = 0;
  sashHeld = false;
  chaiFill = 1;
  /** A train going the other way. */
  readonly meet = new Meet();
  /** Seconds at rest beside a platform. */
  halt = 60;

  private gl: WebGL2RenderingContext;
  private back!: Program; private wet!: Program; private world!: Program; private sprite!: Program; private rain!: Program; private room!: Program; private prop!: Program;
  private quad!: WebGLVertexArrayObject; private inst!: WebGLVertexArrayObject; private instBuf!: WebGLBuffer;
  private data = new Float32Array(12 * 2000);
  private route: string; private atlas: Atlas; private boards: Record<number, string> = {}; private boardOrder = 0;
  private atlasTex!: WebGLTexture; private worldTex!: WebGLTexture; private fbo!: WebGLFramebuffer; private reflTex!: WebGLTexture; private reflFbo!: WebGLFramebuffer; private backTex!: WebGLTexture; private backFbo!: WebGLFramebuffer; private bW = 1; private bH = 1; private backAt: [number, number, number, number] = [0, 0, 1, 1]; private backAge = 0; private wetTex!: WebGLTexture; private wetFbo!: WebGLFramebuffer; private dW = 1; private dH = 1; private fine = false; private rW = 1; private rH = 1; private bolt = 0; private boltAt: [number, number] = [0.4, 1]; private roomTex!: WebGLTexture; private propTex!: WebGLTexture; private fingerTex!: WebGLTexture; private curtTex!: WebGLTexture;
  private props: HTMLCanvasElement; private curtain: HTMLCanvasElement; private weather: Weather = WEATHER.steady;
  /** 0 seated, 1 leaning in until the window fills the screen. */
  lean = 0; leanTo = 0; private view = { x: 0, y: 0, z: 1 };
  /** Where the viewer's head is, -1 to 1, following the pointer. */
  headTo = { x: 0, y: 0 }; private head = { x: 0, y: 0 };
  private bagSwing = { a: 0, v: 0 }; private lastV = 0; private radioK = 0; private chaiPainted = -1;
  private finger = document.createElement('canvas'); private fingerInk = 0; private fingerDirty = true;
  private wW = 1; private wH = 1; private frames = 0;
  private breath = 0; private lampK = 0; private fog = 0.3; private mood: Mood = MOODS.day; private chainPull = 0; private lampPull = 0;
  private flash = 0; private nextStrike = 14; private t = Math.random() * 40; private started = false;

  constructor(private host: HTMLElement, private line: Line, state: CompartmentState, private pace = new Pace()) {
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'default' });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    this.canvas.className = 'scene'; host.appendChild(this.canvas);
    this.atlas = buildAtlas(Math.min(SHEET, gl.getParameter(gl.MAX_TEXTURE_SIZE)), this.route = this.painted = routeOf(state.stationIndex).id); this.props = paintProps(); this.train = trainOf(trainFor(state)); this.curtain = paintCurtain(this.train); this.weather = WEATHER[state.rain];
    this.finger.width = 768; this.finger.height = 512;
    this.sash = this.sashFor(state); this.mood = moodOf(state.time, state.rain, line.leg.land); this.lampK = state.lamp === 'on' ? 1 : 0;
    this.setBoards(state.stationIndex);
    this.layout = layoutRoom(Math.max(280, host.clientWidth), Math.max(300, host.clientHeight));
    this.ready = this.build();
    // If the graphics chip gives up, come back at the lightest setting; after a third time, leave it alone.
    this.canvas.addEventListener('webglcontextlost', (e) => { this.built = false; this.fence = null; this.pace.reset(); if (++this.losses < 3) e.preventDefault(); this.onLost(this.losses >= 3); });
    this.canvas.addEventListener('webglcontextrestored', () => { this.build().catch(() => this.onLost(true)); });
    let wait = 0; window.addEventListener('resize', () => { clearTimeout(wait); wait = window.setTimeout(() => this.resize(), 80); });
  }
  /** Settles when the first frame can be drawn. */
  readonly ready: Promise<void>;
  onLost: (forGood: boolean) => void = () => {};
  private losses = 0; private built = false; private fence: WebGLSync | null = null;

  /** True once the first few pictures are truly drawn, so the page can open on them. */
  shown = false;
  /** Whether to draw now. False while the last frame is still being drawn, or the chip is owed a rest. */
  due(now: number) {
    const gl = this.gl; if (!this.built || this.busy || gl.isContextLost()) return false;
    if (this.fence) {
      if (gl.getSyncParameter(this.fence, gl.SYNC_STATUS) !== gl.SIGNALED) return false;
      gl.deleteSync(this.fence); this.fence = null; if (this.pace.finished(now)) this.resharpen = true;
    }
    return this.pace.due(now);
  }
  /** Draws, and leaves a mark that tells us when the chip has finished. */
  frame(now: number, dt: number, state: CompartmentState) { const fresh = this.resharpen || !this.shown; if (this.resharpen) this.sharpness(); // changing size empties the canvas, so only just before drawing
    this.pace.started(now); this.render(dt, state); const gl = this.gl;
    // Safari calls a picture finished before it is. Reading one dot back makes it wait, so a new or resized picture never shows as black.
    if (fresh) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); this.shown = this.frames > 2; }
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
  setLight(on: boolean) { if (on) { if (this.pace.limit(0)) this.resharpen = true; } else this.pace.limit(LEVELS.length - 1); }

  private async build() {
    const gl = this.gl, lost = this.losses;
    this.back = new Program(gl, FULL_VS, BACK_FS); this.wet = new Program(gl, FULL_VS, WET_FS); this.world = new Program(gl, FULL_VS, WORLD_FS); this.sprite = new Program(gl, SPRITE_VS, SPRITE_FS); this.rain = new Program(gl, FULL_VS, RAIN_FS);
    this.room = new Program(gl, FULL_VS, ROOM_FS); this.prop = new Program(gl, PROP_VS, PROP_FS);
    const all = [this.back, this.wet, this.world, this.sprite, this.rain, this.room, this.prop], ext = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
    while (!all.every((p) => p.done(ext))) await new Promise((r) => setTimeout(r, 30));
    if (gl.isContextLost() || lost !== this.losses) return; all.forEach((p) => p.check());
    const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const vao = () => { const v = gl.createVertexArray()!; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return v; };
    this.quad = vao(); this.inst = vao();
    this.instBuf = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    ['iPos', 'iUv', 'iMisc'].forEach((n, i) => { const l = i + 1; void n; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(l, 1); });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.atlasTex = this.texture(true); this.upload(this.atlasTex, this.atlas.canvas, true);
    this.roomTex = this.texture(false); this.propTex = this.texture(true); this.fingerTex = this.texture(false); this.worldTex = this.texture(true); this.curtTex = this.texture(true); this.upload(this.curtTex, this.curtain, true);
    this.fbo = gl.createFramebuffer()!; this.reflFbo = gl.createFramebuffer()!; this.reflTex = this.texture(true); this.backFbo = gl.createFramebuffer()!; this.backTex = this.texture(false); this.wetFbo = gl.createFramebuffer()!; this.wetTex = this.texture(false); this.fine = !!(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float')); this.chaiPainted = -1; this.fingerDirty = true; this.built = true; this.resize();
  }
  private texture(mips: boolean) {
    const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  private upload(t: WebGLTexture, src: HTMLCanvasElement, mips: boolean) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  }

  private train: Train;
  /** Repaints the compartment as another train. */
  setTrain(id: TrainId) { if (id === this.train.id) return; this.train = trainOf(id); this.curtain = paintCurtain(this.train); if (!this.built || this.gl.isContextLost()) return; this.upload(this.curtTex, this.curtain, true); this.resize(); }

  /** Goes to another station. A new railway has its own trees, houses and people, which take a moment to paint. */
  async travel(index: number, cut = false) {
    this.bound = index;
    const r = routeOf(index).id;
    if (r !== this.route || cut) {
      const trip = ++this.trip; this.route = r; this.busy = true; this.canvas.classList.add('away'); await Promise.all([new Promise((f) => setTimeout(f, 320)), boardFonts(index)]);
      if (trip !== this.trip) return;
      if (this.painted === r) this.setBoards(this.bound); else { this.painted = r; this.atlas = buildAtlas(Math.min(SHEET, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE)), r); this.boards = {}; this.setBoards(this.bound); if (this.built) this.upload(this.atlasTex, this.atlas.canvas, true); } this.started = false; this.busy = false; this.canvas.classList.remove('away');
    } else if (!this.busy) this.setBoards(index);
  }
  private busy = false; private bound = 0; private trip = 0; private painted = '';

  /** Paints the boards for the station we are at and the one ahead. */
  setBoards(index: number) {
    let changed = false;
    for (const i of [index, nextStationIndex(index)]) {
      if (this.boards[i]) continue;
      const slot = `board${this.boardOrder++ % 2}`;
      for (const k of Object.keys(this.boards)) if (this.boards[+k] === slot) delete this.boards[+k];
      this.boards[i] = slot;
      const s = this.atlas.sprites[slot], S = this.atlas.canvas.width, H = this.atlas.canvas.height, c = this.atlas.canvas.getContext('2d')!;
      c.save(); c.translate(s.uv[0] * S, s.uv[1] * H); paintBoard(c, s.uv[2] * S, s.uv[3] * H, STATIONS[i].local, STATIONS[i].name); c.restore(); changed = true;
    }
    if (changed && this.built) this.upload(this.atlasTex, this.atlas.canvas, true);
  }

  resize() {
    if (!this.built || this.gl.isContextLost()) return;
    const w = Math.max(280, this.host.clientWidth), h = Math.max(300, this.host.clientHeight);
    this.layout = layoutRoom(w, h);
    const rs = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3e6 / (w * h))), cv = document.createElement('canvas'); cv.width = Math.round(w * rs); cv.height = Math.round(h * rs);
    const c = cv.getContext('2d')!; c.scale(cv.width / w, cv.height / h); paintRoom(c, this.layout, this.train); this.upload(this.roomTex, cv, false);
    this.sharpness(); this.onLayout(this.layout);
  }
  /** Sizes the pictures to what the machine can draw. */
  private resharpen = false;
  private sharpness() {
    this.resharpen = false;
    const gl = this.gl, { w, h, win } = this.layout, [whole, outside, far] = LEVELS[this.pace.level], dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((whole * 1e6) / (w * h)));
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); this.backAge = 0;
    // The world is drawn only as large as the opening, sharp enough for leaning in.
    const zoom = Math.min(1.35, this.leanScale()), ww = (win.w + PAD * 2) * dpr * zoom, wh = (win.h + PAD * 2) * dpr * zoom, k = Math.min(1, Math.sqrt((outside * 1e6) / (ww * wh)));
    this.wW = Math.max(2, Math.round(ww * k)); this.wH = Math.max(2, Math.round(wh * k));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.worldTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.wW, this.wH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.worldTex, 0); this.rW = Math.max(2, this.wW >> 1); this.rH = Math.max(2, this.wH >> 1); gl.bindTexture(gl.TEXTURE_2D, this.reflTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.rW, this.rH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.reflFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.reflTex, 0);
    const bw = ((win.w + PAD * 2) * 2) / h, bh = 1.3, bk = Math.min(this.wH / ((win.h + PAD * 2) * 2 / h), Math.sqrt((far * 1e6) / (bw * bh))); this.bW = Math.max(2, Math.round(bw * bk)); this.bH = Math.max(2, Math.round(bh * bk));
    gl.bindTexture(gl.TEXTURE_2D, this.backTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.bW, this.bH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.backFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.backTex, 0);
    this.dW = Math.max(2, Math.round(this.wW * 0.8)); this.dH = Math.max(2, Math.round((this.dW * win.h) / win.w));
    gl.bindTexture(gl.TEXTURE_2D, this.wetTex); if (this.fine) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, this.dW, this.dH, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.dW, this.dH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.wetFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.wetTex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private leanScale() { const { w, h, win } = this.layout; return this.layout.portrait ? Math.min(2.4, h / (win.h + 40)) : Math.max(1, Math.min(w / (win.w + 12), h / (win.h + 34), 1.9)); }
  /** Turns a point on the screen into a point in the compartment. */
  toRoom(x: number, y: number) { const { w, h } = this.layout, v = this.view; return { x: (x - w / 2) / v.z + v.x, y: (y - h / 2) / v.z + v.y }; }
  /** The visible part of the opening, in canvas pixels. */
  windowOnCanvas() {
    const { win, w, h } = this.layout, v = this.view, k = this.canvas.width / w, X = (x: number) => Math.max(0, Math.min(w, (x - v.x) * v.z + w / 2)) * k, Y = (y: number) => Math.max(0, Math.min(h, (y - v.y) * v.z + h / 2)) * k;
    const x = X(win.x), y = Y(win.y); return { x, y, w: X(win.x + win.w) - x, h: Y(win.y + win.h) - y };
  }
  private moveView() {
    const { w, h, win } = this.layout, e = this.lean * this.lean * (3 - 2 * this.lean), z = 1 + (this.leanScale() - 1) * e;
    const cx = w / 2 + (win.x + win.w / 2 - w / 2) * e, cy = h / 2 + (win.y + win.h / 2 + 6 - h / 2) * e, mx = w / 2 / z, my = h / 2 / z;
    const n = { x: Math.max(mx, Math.min(w - mx, cx)), y: Math.max(my, Math.min(h - my, cy)), z };
    if (n.x !== this.view.x || n.y !== this.view.y || n.z !== this.view.z) { this.view = n; this.onView(n); }
  }

  private sashFor(s: CompartmentState) { return s.window === 'closed' ? 0 : s.window === 'half' ? 0.5 : 1; }
  pullChain() { this.chainPull = 1; }
  pullLamp() { this.lampPull = 1; }

  /** Wipes the fog along a stroke. Coordinates are in CSS pixels. */
  drawOnGlass(x0: number, y0: number, x1: number, y1: number) {
    const { win } = this.layout, off = this.sash * 0.94 * win.h, c = this.finger.getContext('2d')!;
    const X = (x: number) => ((x - win.x) / win.w) * this.finger.width, Y = (y: number) => ((y - win.y + off) / win.h) * this.finger.height;
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = (13 / win.h) * this.finger.height; c.shadowColor = '#fff'; c.shadowBlur = 4;
    c.beginPath(); c.moveTo(X(x0), Y(y0)); c.lineTo(X(x1) + 0.01, Y(y1)); c.stroke();
    this.fingerInk = 60; this.fingerDirty = true; this.breath = 1;
  }

  render(dt: number, state: CompartmentState) {
    if (!this.built || this.busy || this.gl.isContextLost()) return; this.frames++;
    this.t += state.reducedMotion ? dt * 0.35 : dt;
    const ease = (r: number) => 1 - Math.exp(-dt * r), snap = !this.started; this.started = true;
    const goal = moodOf(state.time, state.rain, this.line.leg.land), mk = snap ? 1 : ease(state.zen ? 0.08 : 0.9), m = this.mood, still = state.reducedMotion;
    { const to = WEATHER[state.rain], k = snap ? 1 : ease(0.7), was = this.weather; this.weather = Object.fromEntries((Object.keys(to) as (keyof Weather)[]).map((q) => [q, mixN(was[q], to[q], k)])) as unknown as Weather; }
    this.lean = still ? this.leanTo : this.lean + (this.leanTo - this.lean) * ease(1.7); if (Math.abs(this.lean - this.leanTo) < 0.001) this.lean = this.leanTo; this.moveView();
    this.head.x += ((still ? 0 : this.headTo.x) - this.head.x) * ease(3); this.head.y += ((still ? 0 : this.headTo.y) - this.head.y) * ease(3);
    this.radioK += ((state.radio ? 1 : 0) - this.radioK) * ease(8);
    // The bag swings as the coach gathers speed, brakes and rocks.
    const pull = dt > 0 && !still ? Math.max(-1.6, Math.min(1.6, (this.line.v - this.lastV) / Math.max(dt, 0.016))) : 0; this.lastV = this.line.v; const b = this.bagSwing, h = Math.min(dt, 0.04);
    b.v += (-b.a * 16 - b.v * 0.9 + pull * 0.55 + (still ? 0 : Math.sin(this.t * 2.1) * this.line.v * 0.012)) * h; b.a = Math.max(-0.4, Math.min(0.4, b.a + b.v * h));
    this.mood = { top: mixV(m.top, goal.top, mk), hor: mixV(m.hor, goal.hor, mk), fog: mixV(m.fog, goal.fog, mk), light: mixV(m.light, goal.light, mk), night: mixN(m.night, goal.night, mk), glow: mixN(m.glow, goal.glow, mk), density: mixN(m.density, goal.density, mk), mist: mixN(m.mist, goal.mist, mk) };
    this.lampK += ((state.lamp === 'on' ? 1 : 0) - this.lampK) * ease(9);
    if (!this.sashHeld) this.sash += (this.sashFor(state) - this.sash) * ease(5.5);
    // Breath mists a shut window slowly; opening it clears the glass fast.
    const fog = (state.window === 'closed' ? 0.8 : state.window === 'half' ? 0.5 : 0.2) * (1 - 0.8 * this.weather.clear * (1 - this.weather.lying)) * (1 - 0.8 * this.weather.dust);
    // Touching the pane mists it at once, so there is something to draw in.
    this.breath *= Math.exp(-dt * 0.05); if (this.breath > 0.5) this.fog += Math.max(0, 0.85 - this.fog) * ease(3.5);
    this.fog += (fog - this.fog) * ease(fog > this.fog ? 0.035 : 0.6);
    this.chainPull = Math.max(0, this.chainPull - dt * 2.4); this.lampPull = Math.max(0, this.lampPull - dt * 3.5);
    if (this.line.v < 0.05) this.halt += dt; else if (!this.line.stations.some((q) => Math.abs(q.x - this.line.x) < 45)) this.halt = 0;
    this.strikes(dt, state);
    this.drawWorld(state); this.drawRoom(state);
  }

  private strikes(dt: number, state: CompartmentState) {
    this.flash *= Math.exp(-dt * 5); this.bolt *= Math.exp(-dt * (this.bolt > 0.6 ? 2 : 9)); this.nextStrike -= dt;
    if (this.nextStrike > 0) return;
    this.nextStrike = state.rain === 'downpour' ? 12 + Math.random() * 24 : 30 + Math.random() * 50;
    if (state.rain !== 'steady' && state.rain !== 'downpour') return;
    if (this.line.tunnelDepth() > 0) return;
    if (!state.reducedMotion && !state.zen) this.strike();
    this.onLightning(1.2 + Math.random() * 3.2);
  }

  strike() { this.flash = 0.45 + Math.random() * 0.35; this.bolt = Math.random() < 0.7 ? 1 : 0; this.boltAt = [(Math.random() - 0.4) * 1.1, Math.random() * 90]; }

  private common(p: Program, cam: number, eye: number, hor: number, p0: [number, number], ps: number) {
    const m = this.mood, L = this.line, r = L.feature('river', cam - 460, cam + 460), t = L.feature('tunnel', cam - 100, cam + 100), road = L.road(cam), s = L.stations, a = s[0], b = s[1], w = this.weather, k = w.light, land = L.leg.land;
    p.set('uRes', this.wW, this.wH).set('uP0', ...p0).set('uPs', ps).set('uHills', L.leg.hills).set('uGrey', w.cloud).set('uBreak', w.brk).set('uAir', w.clear, w.veil, w.wet, w.lying).set('uLand', land === 'desert' ? 1 : 0, land === 'vale' || land === 'hima' ? 1 : 0, land === 'north' ? 1 : land === 'city' ? 2 : 0)
      .set('uCam', cam).set('uT', this.t).set('uHor', hor).set('uF', FOCAL).set('uH', eye)
      .set('uSkyTop', ...m.top).set('uSkyHor', m.hor[0] * k, m.hor[1] * k, m.hor[2] * k).set('uFog', m.fog[0] * k, m.fog[1] * k, m.fog[2] * k).set('uLight', m.light[0] * k, m.light[1] * k, m.light[2] * k).set('uNight', m.night).set('uFlash', this.flash).set('uFogD', m.density * (0.85 + w.rain * 0.3))
      .set('uBio', L.leg.land === 'tea' || L.leg.land === 'hima' ? 1 : 0, L.leg.land === 'coast' ? 1 : 0, L.leg.land === 'plain' || L.leg.land === 'coast' ? 1 : 0, hasWires(L.leg) && eye < 9 && !L.feature('river', cam - 30, cam + 30) ? 1 : 0).set('uRoad', road?.from ?? 0, road?.to ?? 0).set('uBolt', ...this.boltAt, this.bolt)
      .set('uRiver', r?.from ?? 0, r?.to ?? 0).set('uTunnel', t?.from ?? 0, t?.to ?? 0)
      .set('uPlat', a.x - PLATFORM_HALF, a.x + PLATFORM_HALF, b ? b.x - PLATFORM_HALF : 0, b ? b.x + PLATFORM_HALF : 0);
  }

  private drawWorld(state: CompartmentState) {
    const gl = this.gl, { win, h, w } = this.layout, still = state.reducedMotion, v = still ? 0 : this.line.v, rock = v * 0.0011;
    // Horizon a little above the middle of the opening. The frame stays put while the head moves, so near things slide against far ones.
    const cam = this.line.x + this.head.x * 0.55, eye = this.line.eye() - this.head.y * 0.22 + rock * (Math.sin(this.t * 5.3) + 0.6 * Math.sin(this.t * 8.9));
    const drop = Math.max(0, eye - 6) * 0.012, hor = 1 - (2 * (win.y + win.h * (0.46 - drop))) / h + this.head.y * 0.012;
    const ps = (2 / h) * ((win.h + PAD * 2) / this.wH), p0: [number, number] = [((win.x - PAD - w / 2) * 2) / h, 1 - (2 * (win.y + win.h + PAD)) / h], args = [cam, eye, hor, p0, ps] as const;
    const mist = this.mood.mist * (0.7 + this.weather.brk * 0.35), air = { snow: this.weather.lying > 0.5, sun: this.weather.clear, glow: this.mood.glow, night: this.mood.night, mist, t: this.t, calm: still, halt: this.halt, meet: this.meet };
    const n = collectScenery(this.data, this.line, cam, eye, (win.w + PAD * 2) / h / FOCAL, this.atlas.sprites, this.boards, air);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, n * 12));
    // First everything upside down, at half size: what the water will show.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.reflFbo); gl.viewport(0, 0, this.rW, this.rH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.inst);
    this.sprite.use(); this.common(this.sprite, ...args); this.sprite.tex('uAtlas', 0, this.atlasTex).set('uMirror', 1).set('uGlowK', this.mood.glow * 0.9); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.reflTex); gl.generateMipmap(gl.TEXTURE_2D);
    // The far country moves so slowly that every other frame is enough, except when lightning lights it.
    if (this.backAge++ % 2 === 0 || this.flash > 0.02) {
      const bs = (((win.w + PAD * 2) * 2) / h) / this.bW; this.backAt = [p0[0], -0.05, bs * this.bW, bs * this.bH];
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.backFbo); gl.viewport(0, 0, this.bW, this.bH); gl.disable(gl.BLEND); gl.bindVertexArray(this.quad);
      this.back.use(); this.common(this.back, cam, eye, 0, [p0[0], -0.05], bs); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.wW, this.wH);
    gl.disable(gl.BLEND); gl.bindVertexArray(this.quad); this.world.use(); this.common(this.world, ...args); this.world.tex('uRefl', 0, this.reflTex).tex('uBack', 1, this.backTex).set('uB0', this.backAt[0], this.backAt[1]).set('uB1', this.backAt[2], this.backAt[3]).set('uBlur', v * 0.02); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.bindVertexArray(this.inst);
    this.sprite.use().tex('uAtlas', 0, this.atlasTex).set('uMirror', 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.bindVertexArray(this.quad); this.rain.use(); this.common(this.rain, ...args); this.rain.set('uRain', this.weather.rain).set('uFall', this.weather.snow, this.weather.dust).set('uSlant', 0.1 + v * 0.022).set('uBars', 1 - (win.y + win.h) / h, 1 - win.y / h, 4, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.worldTex); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private drawRoom(state: CompartmentState) {
    const gl = this.gl, L = this.layout, { win, h, w } = L, V = this.view, k = this.weather.light, m = { ...this.mood, light: this.mood.light.map((x) => x * k) as V3, hor: this.mood.hor.map((x) => x * k) as V3 }, dark = this.line.tunnelDepth();
    if (this.fingerInk > 0 && (this.frames & 15) === 0) { // the glass mists over again
      this.fingerInk--; const c = this.finger.getContext('2d')!; c.save(); c.shadowBlur = 0; c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.022)'; c.fillRect(0, 0, 768, 512); c.restore(); if (this.fingerInk <= 0) c.clearRect(0, 0, 768, 512); this.fingerDirty = true;
    }
    if (this.fingerDirty) { this.upload(this.fingerTex, this.finger, false); this.fingerDirty = false; }
    gl.disable(gl.BLEND); gl.bindVertexArray(this.quad);
    const pane = Math.max(0, Math.floor(this.sash * 0.94 * this.dH) - 2); gl.bindFramebuffer(gl.FRAMEBUFFER, this.wetFbo); gl.viewport(0, 0, this.dW, this.dH); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, pane, this.dW, this.dH - pane);
    this.wet.use().set('uSize', this.dW, this.dH).set('uWide', win.w / win.h).set('uSash', this.sash).set('uT', this.t).set('uRain', this.weather.rain).set('uDamp', this.weather.damp).set('uV', state.reducedMotion ? 0 : Math.min(1, this.line.v / 25)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    let street = 0; for (const s of this.line.stations) for (let k = -4; k <= 4; k++) { const d = (s.x + k * 15.5 + 7.6 - this.line.x) / 4; street += Math.exp(-d * d); }
    this.room.use().tex('uWorld', 0, this.worldTex).tex('uRoom', 1, this.roomTex).tex('uFinger', 2, this.fingerTex).tex('uWet', 3, this.wetTex)
      .set('uView', V.x, h - V.y, V.z).set('uPad', PAD, PAD).set('uFrost', this.weather.lying * (0.55 + 0.45 * this.weather.snow)).set('uCss', w, h).set('uDpr', this.canvas.width / w).set('uT', this.t).set('uSash', this.sash).set('uFogAmt', this.fog).set('uLamp', this.lampK).set('uNight', m.night).set('uFlash', this.flash).set('uDark', dark)
      .set('uV', state.reducedMotion ? 0 : Math.min(1, this.line.v / 25)).set('uWin', win.x, h - win.y - win.h, win.x + win.w, h - win.y).set('uLight', ...m.light).set('uSkyHor', ...m.hor).set('uLampPos', L.bulb.x, h - L.bulb.y).set('uStreet', street * 0.05 * m.glow);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const fill = Math.round(this.chaiFill * 100);
    if (fill !== this.chaiPainted) { paintChai(this.props.getContext('2d')!, 700, 0, fill / 100); this.upload(this.propTex, this.props, true); this.chaiPainted = fill; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.prop.use().tex('uTex', 0, this.propTex).set('uView', V.x, h - V.y, V.z).set('uRot', 0).set('uPiv', 0, 0).set('uCss', w, h).set('uT', this.t);
    const lit = (at: Rect, day: number): V3 => { const r = Math.hypot(at.x + at.w / 2 - L.bulb.x, at.y + at.h / 2 - L.bulb.y) / win.h, k = this.lampK * (1.1 * Math.exp(-r * 3.2) + 0.32 * Math.exp(-r * 1.1)), o = day * (1 - dark * 0.8); return [m.light[0] * o + k + 0.03, m.light[1] * o + k * 0.68 + 0.04, m.light[2] * o + k * 0.36 + 0.05]; };
    const draw = (r: Rect, u: Rect, l: V3, glow = 0) => { this.prop.set('uRect', r.x, r.y, r.w, r.h).set('uUv', u.x / 1024, u.y / 512, u.w / 1024, u.h / 512).set('uL', ...l).set('uGlow', glow).set('uKind', 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    draw({ ...L.lamp, y: L.lamp.y + Math.sin(this.lampPull * Math.PI) * 2 }, { x: 0, y: 0, w: 200, h: 256 }, lit(L.lamp, 0.5), this.lampK);
    const cl = lit(L.chain, 0.5), pull = Math.sin(this.chainPull * Math.PI) * 13;
    draw({ x: L.chain.x, y: L.chain.y + L.chain.h * 0.48 + pull, w: L.chain.w, h: L.chain.h * 0.5 }, { x: 256, y: 150, w: 346, h: 122 }, cl);
    draw({ x: L.chain.x, y: L.chain.y, w: L.chain.w, h: L.chain.w * 0.388 }, { x: 256, y: 0, w: 350, h: 136 }, cl);
    if (L.bag) { // hook first, then the bag swinging from it
      const s = L.bag.w / 104, px = L.bag.x + 50 * s, py = L.bag.y + 12 * s;
      this.prop.set('uPiv', px, py).set('uRot', -this.bagSwing.a); draw(L.bag, { x: 620, y: 268, w: 104, h: 226 }, lit(L.bag, 0.62)); this.prop.set('uRot', 0).set('uPiv', 0, 0);
    }
    const sink = this.lean * this.lean * win.h * 0.5, low = (r: Rect): Rect => ({ ...r, y: r.y + sink }), chai = low(L.chai);
    draw(low(L.diary), { x: 330, y: 280, w: 164, h: 222 }, lit(L.diary, 0.8));
    draw(low(L.radio), { x: 4, y: 270, w: 300, h: 238 }, lit(L.radio, 0.8), this.radioK * 0.5);
    const tl = lit(L.chai, 0.85); draw(chai, { x: 700, y: 0, w: 180, h: 256 }, tl);
    if (this.chaiFill > 0.05) { this.prop.set('uKind', 1).set('uGlow', Math.min(1, this.chaiFill * 1.6)).set('uL', tl[0] * 0.8, tl[1] * 0.8, tl[2] * 0.8).set('uRect', chai.x - chai.w * 0.4, chai.y - chai.h * 1.15, L.chai.w * 1.8, L.chai.h * 1.35); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    // Curtains hang in front of everything, daylight showing through them.
    const draught = state.reducedMotion ? 0 : (0.12 + this.sash * 0.5) * (0.3 + Math.min(1, this.line.v / 18)), C = L.curtain;
    this.prop.tex('uTex', 0, this.curtTex).set('uKind', 2).set('uGlow', draught);
    for (const side of [0, 1]) {
      const at = { ...C, x: side ? w - C.x - C.w : C.x }, l = lit({ ...at, h: C.h * 0.5 }, 0.74);
      this.prop.set('uL', ...l).set('uRect', at.x, at.y, at.w, at.h).set('uUv', side, 0, side ? -1 : 1, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
}
