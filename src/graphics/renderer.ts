import type { CompartmentState, TimeOfDay } from '../types';
import { STATIONS, nextStationIndex } from '../journey/stations';
import { Line } from '../journey/world';
import { buildAtlas, paintBoard, Atlas } from './atlas';
import { Layout, layoutRoom, paintChai, paintProps, paintRoom, Rect } from './room';
import { collectScenery, EYE, FOCAL, PLATFORM_HALF } from './scenery';
import { FULL_VS, PROP_FS, PROP_VS, RAIN_FS, ROOM_FS, SPRITE_FS, SPRITE_VS, WORLD_FS } from './shaders';

type V3 = [number, number, number];
interface Mood { top: V3; hor: V3; fog: V3; light: V3; night: number; glow: number; density: number }
const MOODS: Record<TimeOfDay, Mood> = {
  day: { top: [0.30, 0.38, 0.42], hor: [0.80, 0.87, 0.84], fog: [0.66, 0.76, 0.74], light: [1.02, 1.06, 0.98], night: 0, glow: 0.1, density: 0.0034 },
  dusk: { top: [0.17, 0.19, 0.34], hor: [0.92, 0.56, 0.42], fog: [0.50, 0.39, 0.44], light: [0.60, 0.47, 0.50], night: 0.45, glow: 0.75, density: 0.0042 },
  night: { top: [0.035, 0.055, 0.105], hor: [0.16, 0.235, 0.32], fog: [0.085, 0.135, 0.19], light: [0.19, 0.245, 0.36], night: 1, glow: 1, density: 0.0055 },
};
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
const mixV = (a: V3, b: V3, t: number): V3 => [mixN(a[0], b[0], t), mixN(a[1], b[1], t), mixN(a[2], b[2], t)];

class Program {
  readonly p: WebGLProgram;
  private u = new Map<string, WebGLUniformLocation | null>();
  constructor(private gl: WebGL2RenderingContext, vs: string, fs: string) {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); this.p = p;
  }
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
  onLightning: (delay: number) => void = () => {};
  /** Sash position now, 0 closed to 1 open. The pointer can hold it. */
  sash = 0;
  sashHeld = false;
  chaiFill = 1;

  private gl: WebGL2RenderingContext;
  private world!: Program; private sprite!: Program; private rain!: Program; private room!: Program; private prop!: Program;
  private quad!: WebGLVertexArrayObject; private inst!: WebGLVertexArrayObject; private instBuf!: WebGLBuffer;
  private data = new Float32Array(12 * 900);
  private atlas: Atlas; private boards: Record<number, string> = {}; private boardOrder = 0;
  private atlasTex!: WebGLTexture; private worldTex!: WebGLTexture; private fbo!: WebGLFramebuffer; private roomTex!: WebGLTexture; private propTex!: WebGLTexture; private fingerTex!: WebGLTexture;
  private props: HTMLCanvasElement; private chaiPainted = -1;
  private finger = document.createElement('canvas'); private fingerInk = 0; private fingerDirty = true;
  private wW = 1; private wH = 1; private dpr = 1; private quality = 1; private slow = 0; private frames = 0;
  private breath = 0; private lampK = 0; private fog = 0.3; private mood: Mood = MOODS.day; private chainPull = 0; private lampPull = 0;
  private flash = 0; private nextStrike = 14; private t = Math.random() * 40; private started = false;

  constructor(private host: HTMLElement, private line: Line, state: CompartmentState) {
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    this.canvas.className = 'scene'; host.appendChild(this.canvas);
    this.atlas = buildAtlas(); this.props = paintProps();
    this.finger.width = 768; this.finger.height = 512;
    this.sash = this.sashFor(state); this.mood = MOODS[state.time]; this.lampK = state.lamp === 'on' ? 1 : 0;
    this.setBoards(state.stationIndex);
    this.build();
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    this.canvas.addEventListener('webglcontextrestored', () => { this.build(); this.resize(); });
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  private build() {
    const gl = this.gl;
    this.world = new Program(gl, FULL_VS, WORLD_FS); this.sprite = new Program(gl, SPRITE_VS, SPRITE_FS); this.rain = new Program(gl, FULL_VS, RAIN_FS);
    this.room = new Program(gl, FULL_VS, ROOM_FS); this.prop = new Program(gl, PROP_VS, PROP_FS);
    const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const vao = () => { const v = gl.createVertexArray()!; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return v; };
    this.quad = vao(); this.inst = vao();
    this.instBuf = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    ['iPos', 'iUv', 'iMisc'].forEach((n, i) => { const l = gl.getAttribLocation(this.sprite.p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(l, 1); });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.atlasTex = this.texture(true); this.upload(this.atlasTex, this.atlas.canvas, true);
    this.roomTex = this.texture(false); this.propTex = this.texture(true); this.fingerTex = this.texture(false); this.worldTex = this.texture(true);
    this.fbo = gl.createFramebuffer()!; this.chaiPainted = -1; this.fingerDirty = true;
  }
  private texture(mips: boolean) {
    const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  private upload(t: WebGLTexture, src: HTMLCanvasElement, mips: boolean) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  }

  /** Paints the boards for the station we are at and the one ahead. */
  setBoards(index: number) {
    let changed = false;
    for (const i of [index, nextStationIndex(index)]) {
      if (this.boards[i]) continue;
      const slot = `board${this.boardOrder++ % 2}`;
      for (const k of Object.keys(this.boards)) if (this.boards[+k] === slot) delete this.boards[+k];
      this.boards[i] = slot;
      const s = this.atlas.sprites[slot], S = this.atlas.canvas.width, c = this.atlas.canvas.getContext('2d')!;
      c.save(); c.translate(s.uv[0] * S, s.uv[1] * S); paintBoard(c, s.uv[2] * S, s.uv[3] * S, STATIONS[i].devanagari, STATIONS[i].name); c.restore(); changed = true;
    }
    if (changed && this.atlasTex) this.upload(this.atlasTex, this.atlas.canvas, true);
  }

  resize() {
    const w = Math.max(280, this.host.clientWidth), h = Math.max(300, this.host.clientHeight), gl = this.gl;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2) * (this.quality < 1 ? Math.max(0.6, this.quality) : 1);
    this.canvas.width = Math.round(w * this.dpr); this.canvas.height = Math.round(h * this.dpr);
    this.layout = layoutRoom(w, h);
    const rs = Math.min(2, window.devicePixelRatio || 1), cv = document.createElement('canvas'); cv.width = Math.round(w * rs); cv.height = Math.round(h * rs);
    const c = cv.getContext('2d')!; c.scale(cv.width / w, cv.height / h); paintRoom(c, this.layout); this.upload(this.roomTex, cv, false);
    const k = Math.min(1, Math.sqrt((1.5e6 * this.quality) / (this.canvas.width * this.canvas.height)));
    this.wW = Math.max(2, Math.round(this.canvas.width * k)); this.wH = Math.max(2, Math.round(this.canvas.height * k));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.worldTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.wW, this.wH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.worldTex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.onLayout(this.layout);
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
    const gl = this.gl; if (gl.isContextLost()) return;
    this.t += state.reducedMotion ? dt * 0.35 : dt;
    // Halve the load if this machine cannot keep up.
    if (this.frames++ > 30 && document.visibilityState === 'visible') { this.slow = this.slow * 0.96 + (dt > 0.03 ? 0.04 : 0); if (this.slow > 0.7 && this.quality > 0.3) { this.quality *= 0.7; this.slow = 0; this.frames = 0; this.resize(); } }
    const ease = (r: number) => 1 - Math.exp(-dt * r), snap = !this.started; this.started = true;
    const goal = MOODS[state.time], mk = snap ? 1 : ease(0.9), m = this.mood;
    this.mood = { top: mixV(m.top, goal.top, mk), hor: mixV(m.hor, goal.hor, mk), fog: mixV(m.fog, goal.fog, mk), light: mixV(m.light, goal.light, mk), night: mixN(m.night, goal.night, mk), glow: mixN(m.glow, goal.glow, mk), density: mixN(m.density, goal.density, mk) };
    this.lampK += ((state.lamp === 'on' ? 1 : 0) - this.lampK) * ease(9);
    if (!this.sashHeld) this.sash += (this.sashFor(state) - this.sash) * ease(5.5);
    // Breath mists a shut window slowly; opening it clears the glass fast.
    const fog = state.window === 'closed' ? 0.8 : state.window === 'half' ? 0.5 : 0.2;
    // Touching the pane mists it at once, so there is something to draw in.
    this.breath *= Math.exp(-dt * 0.05); if (this.breath > 0.5) this.fog += Math.max(0, 0.85 - this.fog) * ease(3.5);
    this.fog += (fog - this.fog) * ease(fog > this.fog ? 0.035 : 0.6);
    this.chainPull = Math.max(0, this.chainPull - dt * 2.4); this.lampPull = Math.max(0, this.lampPull - dt * 3.5);
    this.strikes(dt, state);
    this.drawWorld(state); this.drawRoom(state);
  }

  private strikes(dt: number, state: CompartmentState) {
    this.flash *= Math.exp(-dt * 5); this.nextStrike -= dt;
    if (this.nextStrike > 0) return;
    this.nextStrike = 26 + Math.random() * 45;
    if (this.line.tunnelDepth() > 0) return;
    if (!state.reducedMotion) this.flash = 0.45 + Math.random() * 0.35;
    this.onLightning(1.2 + Math.random() * 3.2);
  }

  private common(p: Program, aspectH: number) {
    const m = this.mood, L = this.line, r = L.feature('river', L.x - 420, L.x + 420), t = L.feature('tunnel', L.x - 100, L.x + 100), s = L.stations, a = s[0], b = s[1];
    p.set('uRes', this.wW, this.wH).set('uCam', L.x).set('uT', this.t).set('uHor', aspectH).set('uF', FOCAL).set('uH', EYE)
      .set('uSkyTop', ...m.top).set('uSkyHor', ...m.hor).set('uFog', ...m.fog).set('uLight', ...m.light).set('uNight', m.night).set('uFlash', this.flash).set('uFogD', m.density)
      .set('uRiver', r?.from ?? 0, r?.to ?? 0).set('uTunnel', t?.from ?? 0, t?.to ?? 0)
      .set('uPlat', a.x - PLATFORM_HALF, a.x + PLATFORM_HALF, b ? b.x - PLATFORM_HALF : 0, b ? b.x + PLATFORM_HALF : 0);
  }

  private drawWorld(state: CompartmentState) {
    const gl = this.gl, { win, h } = this.layout, v = state.reducedMotion ? 0 : this.line.v;
    // Horizon sits a little above the middle of the opening.
    const hor = 1 - (2 * (win.y + win.h * 0.46)) / h;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.wW, this.wH);
    // Only the part behind the window is ever seen.
    const k = this.wH / h; gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor((win.x - 24) * k), Math.floor((h - win.y - win.h - 24) * k), Math.ceil((win.w + 48) * k), Math.ceil((win.h + 48) * k));
    gl.disable(gl.BLEND); gl.bindVertexArray(this.quad); this.world.use(); this.common(this.world, hor); this.world.set('uBlur', v * 0.02); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const n = collectScenery(this.data, this.line, this.wW / this.wH, this.atlas.sprites, this.boards, this.mood.glow);
    gl.bindVertexArray(this.inst); gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, n * 12));
    this.sprite.use(); this.common(this.sprite, hor); this.sprite.tex('uAtlas', 0, this.atlasTex); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.bindVertexArray(this.quad); this.rain.use(); this.common(this.rain, hor); this.rain.set('uSlant', 0.1 + v * 0.022).set('uBars', 1 - (win.y + win.h) / h, 1 - win.y / h, 4, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.SCISSOR_TEST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.worldTex); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private drawRoom(state: CompartmentState) {
    const gl = this.gl, L = this.layout, { win, h, w } = L, m = this.mood, dark = this.line.tunnelDepth();
    if (this.fingerInk > 0 && (this.frames & 15) === 0) { // the glass mists over again
      this.fingerInk--; const c = this.finger.getContext('2d')!; c.save(); c.shadowBlur = 0; c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.022)'; c.fillRect(0, 0, 768, 512); c.restore(); if (this.fingerInk <= 0) c.clearRect(0, 0, 768, 512); this.fingerDirty = true;
    }
    if (this.fingerDirty) { this.upload(this.fingerTex, this.finger, false); this.fingerDirty = false; }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.disable(gl.BLEND); gl.bindVertexArray(this.quad);
    let street = 0; for (const s of this.line.stations) for (let k = -4; k <= 4; k++) { const d = (s.x + k * 15.5 + 7.6 - this.line.x) / 4; street += Math.exp(-d * d); }
    this.room.use().tex('uWorld', 0, this.worldTex).tex('uRoom', 1, this.roomTex).tex('uFinger', 2, this.fingerTex)
      .set('uCss', w, h).set('uDpr', this.canvas.width / w).set('uT', this.t).set('uSash', this.sash).set('uFogAmt', this.fog).set('uLamp', this.lampK).set('uNight', m.night).set('uFlash', this.flash).set('uDark', dark)
      .set('uV', state.reducedMotion ? 0 : Math.min(1, this.line.v / 25)).set('uWin', win.x, h - win.y - win.h, win.x + win.w, h - win.y).set('uLight', ...m.light).set('uSkyHor', ...m.hor).set('uLampPos', L.bulb.x, h - L.bulb.y).set('uStreet', street * 0.05 * m.glow);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const fill = Math.round(this.chaiFill * 100);
    if (fill !== this.chaiPainted) { paintChai(this.props.getContext('2d')!, 700, 0, fill / 100); this.upload(this.propTex, this.props, true); this.chaiPainted = fill; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.prop.use().tex('uTex', 0, this.propTex).set('uCss', w, h).set('uT', this.t);
    const lit = (at: Rect, day: number): V3 => { const r = Math.hypot(at.x + at.w / 2 - L.bulb.x, at.y + at.h / 2 - L.bulb.y) / win.h, k = this.lampK * (1.1 * Math.exp(-r * 3.2) + 0.32 * Math.exp(-r * 1.1)), o = day * (1 - dark * 0.8); return [m.light[0] * o + k + 0.03, m.light[1] * o + k * 0.68 + 0.04, m.light[2] * o + k * 0.36 + 0.05]; };
    const draw = (r: Rect, u: Rect, l: V3, glow = 0) => { this.prop.set('uRect', r.x, r.y, r.w, r.h).set('uUv', u.x / 1024, u.y / 512, u.w / 1024, u.h / 512).set('uL', ...l).set('uGlow', glow).set('uKind', 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    draw({ ...L.lamp, y: L.lamp.y + Math.sin(this.lampPull * Math.PI) * 2 }, { x: 0, y: 0, w: 200, h: 256 }, lit(L.lamp, 0.5), this.lampK);
    const cl = lit(L.chain, 0.5), pull = Math.sin(this.chainPull * Math.PI) * 13;
    draw({ x: L.chain.x, y: L.chain.y + L.chain.h * 0.48 + pull, w: L.chain.w, h: L.chain.h * 0.5 }, { x: 256, y: 150, w: 346, h: 122 }, cl);
    draw({ x: L.chain.x, y: L.chain.y, w: L.chain.w, h: L.chain.w * 0.388 }, { x: 256, y: 0, w: 350, h: 136 }, cl);
    const tl = lit(L.chai, 0.85); draw(L.chai, { x: 700, y: 0, w: 180, h: 256 }, tl);
    if (this.chaiFill > 0.05) { this.prop.set('uKind', 1).set('uGlow', Math.min(1, this.chaiFill * 1.6)).set('uL', tl[0] * 0.8, tl[1] * 0.8, tl[2] * 0.8).set('uRect', L.chai.x - L.chai.w * 0.4, L.chai.y - L.chai.h * 1.15, L.chai.w * 1.8, L.chai.h * 1.35); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
}
