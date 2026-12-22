import { species } from './flora';
import { trainOf } from '../journey/trains';
import { ROUTES } from '../journey/stations';
import { coach, FOLK, volume } from './folk';
import { HEART as M } from './heart';
import { DESERT as D, VALE as V, northern } from './north';
import { gopuram, pole, span, vallam, villa, washing } from './built';

/** Everything that stands in the landscape, painted once at start-up. */
export interface Sprite {
  uv: [number, number, number, number];
  /** Size in metres. */
  w: number;
  h: number;
}
type Ctx = CanvasRenderingContext2D;
export type Painter = (c: Ctx, w: number, h: number, r: () => number) => void;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shade = (r: number, g: number, b: number, k: number, a = 1) =>
  `rgba(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0},${a})`;

/** One palm frond: a drooping rib with leaflets hanging either side. */
function frond(c: Ctx, x: number, y: number, ang: number, len: number, droop: number, k: number, r: () => number) {
  const n = 34;
  let px = x, py = y, a = ang;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const nx = px + Math.cos(a) * (len / n), ny = py + Math.sin(a) * (len / n);
    a += ((ang < -Math.PI / 2 ? -1.5 * Math.PI : Math.PI / 2) - a) * droop * (0.25 + t) * (1.6 / n);
    const ll = len * 0.3 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14));
    for (const side of [-1, 1]) {
      const la = a + side * (0.95 - t * 0.45) + (r() - 0.5) * 0.2;
      const lx = nx + Math.cos(la) * ll, ly = ny + Math.sin(la) * ll * 0.8 + ll * 0.38;
      c.strokeStyle = shade(74, 112, 38, k * (side < 0 ? 1.18 : 0.72) * (0.8 + r() * 0.4));
      c.lineWidth = Math.max(1, len * 0.014);
      c.beginPath();
      c.moveTo(nx, ny);
      c.quadraticCurveTo((nx + lx) / 2 + side * 2, (ny + ly) / 2 - ll * 0.08, lx, ly);
      c.stroke();
    }
    c.strokeStyle = shade(120, 128, 56, k);
    c.lineWidth = Math.max(1, len * 0.018 * (1 - t));
    c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
    px = nx; py = ny;
  }
}

const palm = (lean: number): Painter => (c, w, h, r) => {
  const topX = w * (0.5 + lean * 0.08), topY = h * 0.27, baseX = w * (0.5 - lean * 0.14);
  const seg = 60;
  for (let i = 0; i < seg; i++) {
    const t = i / seg, x = baseX + (topX - baseX) * (t * t * 0.6 + t * 0.4), y = h - (h - topY) * t;
    const tw = w * (0.034 - 0.016 * t) * (t < 0.06 ? 1.5 - t * 8 : 1);
    const g = c.createLinearGradient(x - tw, 0, x + tw, 0);
    const k = 0.82 + (i % 2) * 0.14 + r() * 0.1;
    g.addColorStop(0, shade(150, 138, 116, k)); g.addColorStop(1, shade(66, 58, 48, k));
    c.fillStyle = g; c.fillRect(x - tw, y - h / seg, tw * 2, h / seg + 1);
  }
  const fr: [number, number, number][] = [];
  for (let i = 0; i < 17; i++) fr.push([(-Math.PI * 1.17) + (i / 16) * Math.PI * 1.34 + (r() - 0.5) * 0.16, 0.36 + r() * 0.1, i % 3 === 0 ? 0.62 : 0.8 + r() * 0.4]);
  fr.sort((a, b) => a[2] - b[2]);
  for (const [a, l, k] of fr) frond(c, topX, topY, a, w * l * 0.92, 0.75 + r() * 0.6, k, r);
  for (let i = 0; i < 7; i++) {
    const x = topX + (r() - 0.5) * w * 0.09, y = topY + h * 0.012 + r() * h * 0.022;
    c.fillStyle = shade(110, 122, 44, 0.65 + r() * 0.55);
    c.beginPath(); c.ellipse(x, y, w * 0.016, w * 0.021, 0, 0, 7); c.fill();
  }
};

/** Foliage built from thousands of small dabs, lit from above. */
const banana: Painter = (c, w, h, r) => {
  for (let s = 0; s < 4; s++) {
    const x = w * (0.26 + s * 0.16), top = h * (0.42 + r() * 0.16);
    c.strokeStyle = 'rgb(118,128,64)'; c.lineWidth = w * 0.035; c.beginPath(); c.moveTo(x, h); c.lineTo(x, top); c.stroke();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.06 + (i / 6) * 0.88) + (r() - 0.5) * 0.2, l = h * (0.3 + r() * 0.12), k = 0.7 + r() * 0.5;
      const ex = x + Math.cos(a) * l * 0.8, ey = top + Math.sin(a) * l + Math.abs(Math.cos(a)) * l * 0.55;
      const mx = x + Math.cos(a) * l * 0.5, my = top + Math.sin(a) * l * 1.05;
      const nx = -(ey - top), ny = ex - x, nl = Math.hypot(nx, ny) || 1, b = w * 0.075;
      c.fillStyle = shade(112, 152, 48, k); c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(mx + (nx / nl) * b, my + (ny / nl) * b, ex, ey); c.quadraticCurveTo(mx, my, x, top); c.fill();
      c.fillStyle = shade(84, 122, 36, k); c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(mx, my, ex, ey); c.quadraticCurveTo(mx - (nx / nl) * b, my - (ny / nl) * b, x, top); c.fill();
    }
  }
};
const blades = (col: [number, number, number]): Painter => (c, w, h, r) => {
  c.lineCap = 'round';
  for (let i = 0; i < 240; i++) {
    const x = w * (0.14 + r() * 0.72), foot = h * (0.9 + r() * 0.1), l = h * (0.35 + r() * 0.62) * (1 - Math.abs(x / w - 0.5) * 0.9), b = (x / w - 0.5) * w * 0.35 + (r() - 0.5) * w * 0.3;
    c.strokeStyle = shade(...col, 0.4 + r() * 0.7); c.lineWidth = w * (0.006 + r() * 0.01);
    c.beginPath(); c.moveTo(x, foot); c.quadraticCurveTo(x + b * 0.15, foot - l * 0.7, x + b, foot - l * (0.75 + r() * 0.15)); c.stroke();
  }
  // Sink the roots into the ground
  c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, h * 0.72, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, h * 0.72, w, h * 0.28);
};
/** A Konkan house: laterite plinth, limewash, Mangalore-tile roof with deep eaves. */
/** Whitewashed village church of Goa. */
const church: Painter = (c, w, h, r) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgb(248,246,236)'); g.addColorStop(1, 'rgb(186,190,186)');
  c.fillStyle = g; c.fillRect(w * 0.1, h * 0.5, w * 0.8, h * 0.5); for (const x of [0.08, 0.72]) { c.fillRect(w * x, h * 0.3, w * 0.2, h * 0.7); c.beginPath(); c.moveTo(w * x, h * 0.3); c.lineTo(w * (x + 0.1), h * 0.17); c.lineTo(w * (x + 0.2), h * 0.3); c.fill(); }
  c.beginPath(); c.moveTo(w * 0.28, h * 0.5); c.bezierCurveTo(w * 0.32, h * 0.38, w * 0.4, h * 0.4, w * 0.42, h * 0.27); c.lineTo(w * 0.58, h * 0.27); c.bezierCurveTo(w * 0.6, h * 0.4, w * 0.68, h * 0.38, w * 0.72, h * 0.5); c.fill();
  c.fillStyle = 'rgb(230,226,210)'; c.fillRect(w * 0.488, h * 0.12, w * 0.024, h * 0.16); c.fillRect(w * 0.455, h * 0.16, w * 0.09, h * 0.022);
  c.fillStyle = 'rgba(70,82,92,.7)'; for (const [x, y] of [[0.14, 0.38], [0.78, 0.38], [0.14, 0.58], [0.78, 0.58], [0.34, 0.56], [0.58, 0.56]]) { c.beginPath(); c.roundRect(w * x, h * y, w * 0.08, h * 0.1, [w * 0.04, w * 0.04, 0, 0]); c.fill(); }
  c.fillStyle = 'rgb(82,48,34)'; c.beginPath(); c.roundRect(w * 0.43, h * 0.76, w * 0.14, h * 0.24, [w * 0.07, w * 0.07, 0, 0]); c.fill();
  c.fillStyle = 'rgba(120,128,122,.5)'; for (const y of [0.52, 0.72]) c.fillRect(w * 0.08, h * y, w * 0.84, h * 0.012);
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(74,82,70,${r() * 0.14})`; c.fillRect(w * (0.1 + r() * 0.8), h * (0.5 + r() * 0.2), w * 0.008, h * (0.04 + r() * 0.22)); }
};
/** An egret on the wing, seen from the side. */
const flier = (up: number): Painter => (c, w, h) => {
  c.fillStyle = 'rgb(250,252,250)'; c.beginPath(); c.ellipse(w * 0.5, h * 0.55, w * 0.2, h * 0.07, 0, 0, 7); c.fill(); c.fillRect(w * 0.62, h * 0.51, w * 0.16, h * 0.05); c.fillStyle = 'rgb(236,170,48)'; c.fillRect(w * 0.77, h * 0.52, w * 0.08, h * 0.03);
  c.fillStyle = 'rgb(56,56,52)'; c.fillRect(w * 0.1, h * 0.55, w * 0.22, h * 0.025);
  for (const [k, col] of [[0.8, 'rgb(206,214,212)'], [1, 'rgb(250,252,250)']] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(w * 0.42, h * 0.55); c.quadraticCurveTo(w * (0.4 - 0.1 * k), h * (0.55 - up * 0.3 * k), w * (0.3 - 0.06 * k), h * (0.55 - up * 0.5 * k)); c.quadraticCurveTo(w * 0.52, h * (0.55 - up * 0.3), w * 0.62, h * 0.55); c.fill(); }
};
const temple: Painter = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgb(236,232,214)'); g.addColorStop(1, 'rgb(150,150,142)');
  c.fillStyle = g; c.fillRect(w * 0.14, h * 0.66, w * 0.72, h * 0.34);
  for (let i = 0; i < 9; i++) { const t = i / 9, hw = w * 0.27 * Math.pow(1 - t, 0.7) + w * 0.03; c.fillStyle = g; c.fillRect(w / 2 - hw, h * (0.66 - t * 0.5) - h * 0.05, hw * 2, h * 0.05); c.fillStyle = 'rgba(70,60,50,.32)'; c.fillRect(w / 2 - hw, h * (0.66 - t * 0.5) - h * 0.008, hw * 2, h * 0.008); }
  c.fillStyle = 'rgb(214,160,52)'; c.beginPath(); c.ellipse(w / 2, h * 0.13, w * 0.035, h * 0.03, 0, 0, 7); c.fill();
  c.fillStyle = 'rgb(226,98,30)'; c.beginPath(); c.moveTo(w * 0.51, h * 0.01); c.lineTo(w * 0.72, h * 0.045); c.lineTo(w * 0.51, h * 0.08); c.fill(); c.fillRect(w * 0.5, 0, w * 0.012, h * 0.12);
  c.fillStyle = 'rgb(58,34,26)'; c.beginPath(); c.moveTo(w * 0.4, h); c.lineTo(w * 0.4, h * 0.8); c.quadraticCurveTo(w * 0.5, h * 0.7, w * 0.6, h * 0.8); c.lineTo(w * 0.6, h); c.fill();
  c.fillStyle = 'rgba(255,190,92,.9)'; c.beginPath(); c.arc(w * 0.5, h * 0.88, w * 0.028, 0, 7); c.fill();
};
/** Overhead electric mast with its bracket arm. */
const mast: Painter = (c, w, h) => {
  c.fillStyle = 'rgb(92,98,98)'; c.fillRect(w * 0.46, 0, w * 0.018, h); c.fillRect(w * 0.525, 0, w * 0.018, h);
  c.strokeStyle = 'rgb(76,82,82)'; c.lineWidth = w * 0.01;
  for (let i = 0; i < 34; i++) { c.beginPath(); c.moveTo(w * (i % 2 ? 0.47 : 0.535), (i / 34) * h); c.lineTo(w * (i % 2 ? 0.535 : 0.47), ((i + 1) / 34) * h); c.stroke(); }
  c.lineWidth = w * 0.016; c.beginPath(); c.moveTo(w * 0.5, h * 0.05); c.lineTo(w * 0.98, h * 0.12); c.moveTo(w * 0.5, h * 0.2); c.lineTo(w * 0.98, h * 0.12); c.stroke();
  c.fillStyle = 'rgb(110,54,34)'; for (let i = 0; i < 5; i++) c.fillRect(w * (0.57 + i * 0.02), h * 0.055, w * 0.01, h * 0.022);
};
const egret: Painter = (c, w, h) => {
  c.strokeStyle = 'rgb(40,40,36)'; c.lineWidth = w * 0.03; for (const x of [0.46, 0.54]) { c.beginPath(); c.moveTo(w * x, h * 0.6); c.lineTo(w * x, h); c.stroke(); }
  c.fillStyle = 'rgb(246,248,244)'; c.beginPath(); c.ellipse(w * 0.46, h * 0.52, w * 0.3, h * 0.13, 0.3, 0, 7); c.fill();
  c.strokeStyle = 'rgb(246,248,244)'; c.lineWidth = w * 0.085; c.beginPath(); c.moveTo(w * 0.64, h * 0.46); c.bezierCurveTo(w * 0.92, h * 0.34, w * 0.56, h * 0.24, w * 0.74, h * 0.12); c.stroke();
  c.fillStyle = 'rgb(236,170,48)'; c.beginPath(); c.moveTo(w * 0.76, h * 0.08); c.lineTo(w, h * 0.14); c.lineTo(w * 0.76, h * 0.15); c.fill();
};
const buffalo: Painter = (c, w, h) => {
  c.fillStyle = 'rgb(46,42,42)'; c.beginPath(); c.ellipse(w * 0.45, h * 0.46, w * 0.34, h * 0.25, 0, 0, 7); c.fill();
  for (const x of [0.2, 0.3, 0.6, 0.7]) c.fillRect(w * x, h * 0.55, w * 0.065, h * 0.45);
  c.beginPath(); c.ellipse(w * 0.84, h * 0.42, w * 0.12, h * 0.12, 0.5, 0, 7); c.fill();
  c.strokeStyle = 'rgb(88,80,74)'; c.lineWidth = h * 0.05; c.beginPath(); c.moveTo(w * 0.84, h * 0.32); c.quadraticCurveTo(w * 0.72, h * 0.1, w * 0.62, h * 0.24); c.stroke();
  c.fillStyle = 'rgba(190,206,210,.22)'; c.beginPath(); c.ellipse(w * 0.42, h * 0.28, w * 0.24, h * 0.05, 0, 0, 7); c.fill();
};
const boat: Painter = (c, w, h) => {
  c.fillStyle = 'rgb(64,42,32)'; c.beginPath(); c.moveTo(0, h * 0.52); c.quadraticCurveTo(w * 0.5, h * 0.86, w, h * 0.42); c.quadraticCurveTo(w * 0.86, h, w * 0.5, h); c.quadraticCurveTo(w * 0.12, h, 0, h * 0.52); c.fill();
  c.strokeStyle = 'rgb(52,116,142)'; c.lineWidth = h * 0.06; c.beginPath(); c.moveTo(w * 0.02, h * 0.57); c.quadraticCurveTo(w * 0.5, h * 0.92, w * 0.98, h * 0.48); c.stroke();
  c.fillStyle = 'rgb(168,142,92)'; c.beginPath(); c.moveTo(w * 0.28, h * 0.74); c.quadraticCurveTo(w * 0.45, h * 0.06, w * 0.64, h * 0.72); c.fill();
};
const platformLamp: Painter = (c, w, h) => {
  c.fillStyle = 'rgb(58,72,70)'; c.fillRect(w * 0.47, h * 0.1, w * 0.06, h * 0.9); c.fillRect(w * 0.42, h * 0.88, w * 0.16, h * 0.12);
  c.strokeStyle = 'rgb(58,72,70)'; c.lineWidth = w * 0.045; c.beginPath(); c.moveTo(w * 0.5, h * 0.13); c.quadraticCurveTo(w * 0.62, h * 0.0, w * 0.8, h * 0.07); c.stroke();
  c.fillStyle = 'rgb(44,54,52)'; c.beginPath(); c.moveTo(w * 0.64, h * 0.1); c.lineTo(w * 0.8, h * 0.055); c.lineTo(w * 0.97, h * 0.1); c.fill();
  c.fillStyle = 'rgb(255,214,140)'; c.beginPath(); c.ellipse(w * 0.805, h * 0.105, w * 0.1, h * 0.014, 0, 0, 7); c.fill();
};
const bench: Painter = (c, w, h) => {
  c.fillStyle = 'rgb(116,122,114)'; for (const x of [0.12, 0.8]) c.fillRect(w * x, h * 0.45, w * 0.08, h * 0.55);
  for (const [y, k] of [[0.05, 1], [0.2, 0.9], [0.45, 1.15]]) { c.fillStyle = shade(54, 98, 112, k); c.fillRect(w * 0.04, h * y, w * 0.92, h * 0.11); }
};
/** The tea stall. Its shutters are up at any hour. */
const stall: Painter = (c, w, h) => {
  c.fillStyle = 'rgb(38,84,96)'; c.fillRect(w * 0.08, h * 0.2, w * 0.84, h * 0.8);
  const g = c.createLinearGradient(0, h * 0.24, 0, h * 0.62); g.addColorStop(0, 'rgb(255,208,122)'); g.addColorStop(1, 'rgb(206,120,58)'); c.fillStyle = g; c.fillRect(w * 0.13, h * 0.24, w * 0.74, h * 0.38);
  const cols = ['rgb(196,52,38)', 'rgb(236,186,44)', 'rgb(56,124,82)', 'rgb(232,226,204)', 'rgb(44,96,150)'];
  for (let j = 0; j < 2; j++) { for (let i = 0; i < 15; i++) { c.fillStyle = cols[(i * 7 + j * 3) % 5]; c.fillRect(w * (0.15 + i * 0.047), h * (0.27 + j * 0.095), w * 0.036, h * 0.065); } c.fillStyle = 'rgb(84,50,32)'; c.fillRect(w * 0.13, h * (0.335 + j * 0.095), w * 0.74, h * 0.012); }
  c.fillStyle = 'rgb(76,48,36)'; c.beginPath(); c.ellipse(w * 0.56, h * 0.48, w * 0.05, h * 0.032, 0, 0, 7); c.fill(); c.fillStyle = 'rgb(240,238,226)'; c.fillRect(w * 0.49, h * 0.51, w * 0.14, h * 0.11);
  c.fillStyle = 'rgb(176,182,178)'; c.beginPath(); c.ellipse(w * 0.32, h * 0.57, w * 0.07, h * 0.045, 0, 0, 7); c.fill(); c.fillRect(w * 0.25, h * 0.565, w * 0.14, h * 0.055);
  c.fillStyle = 'rgb(214,218,206)'; c.fillRect(w * 0.05, h * 0.62, w * 0.9, h * 0.035);
  c.fillStyle = 'rgb(236,188,40)'; c.fillRect(w * 0.13, h * 0.71, w * 0.74, h * 0.18); c.fillStyle = 'rgb(28,24,20)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.15}px Khand`; c.fillText('CHAI', w / 2, h * 0.808);
  c.fillStyle = 'rgb(152,60,42)'; c.beginPath(); c.moveTo(0, h * 0.22); c.lineTo(w * 0.06, h * 0.08); c.lineTo(w * 0.94, h * 0.08); c.lineTo(w, h * 0.22); c.fill(); c.fillStyle = 'rgba(255,240,220,.75)'; for (let i = 0; i < 9; i += 2) { c.beginPath(); c.moveTo(w * (i / 9), h * 0.22); c.lineTo(w * (0.06 + (i / 9) * 0.88), h * 0.08); c.lineTo(w * (0.06 + ((i + 1) / 9) * 0.88), h * 0.08); c.lineTo(w * ((i + 1) / 9), h * 0.22); c.fill(); }
};

export function paintBoard(c: Ctx, w: number, h: number, local: string, name: string) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = 'rgb(120,124,118)'; c.fillRect(w * 0.1, h * 0.5, w * 0.035, h * 0.5); c.fillRect(w * 0.865, h * 0.5, w * 0.035, h * 0.5);
  const bh = h * 0.66;
  c.fillStyle = 'rgb(28,26,22)'; c.fillRect(0, 0, w, bh);
  const g = c.createLinearGradient(0, 0, w * 0.4, bh); g.addColorStop(0, 'rgb(255,206,28)'); g.addColorStop(1, 'rgb(238,176,16)');
  c.fillStyle = g; c.fillRect(w * 0.012, h * 0.02, w * 0.976, bh - h * 0.04);
  c.fillStyle = 'rgb(22,18,14)'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const fit = (t: string, size: number, y: number) => { c.font = `700 ${size}px Khand, Catamaran, "Hind Siliguri", "Noto Nastaliq Urdu"`; const m = c.measureText(t).width; if (m > w * 0.88) c.font = `700 ${(size * w * 0.88) / m}px Khand, Catamaran, "Hind Siliguri", "Noto Nastaliq Urdu"`; c.fillText(t, w / 2, y); };
  const urdu = /[\u0600-\u06ff]/.test(local); fit(local, h * (urdu ? 0.2 : 0.35), h * (urdu ? 0.2 : 0.225));
  fit(name.toUpperCase(), h * 0.27, h * 0.505);
  for (let i = 0; i < 26; i++) { const x = ((i * 73) % 97) / 97; c.fillStyle = `rgba(96,50,20,${0.05 + ((i * 31) % 10) / 90})`; c.fillRect(x * w, h * 0.02, 2, bh * (0.1 + ((i * 17) % 13) / 18)); }
}

const soft = (p: Painter): Painter => (c, w, h, r) => { p(c, w, h, r); volume(c, w, h, 0.7); };
const ROOF: number[] = [186, 84, 50], SLATE: number[] = [150, 62, 46];
/** The sheet, for foliage drawn at `px` sheet pixels to the design pixel. */
type Entry = [name: string, px: number, wide: number, tall: number, paint: Painter, routes?: string[]];
const K = 'konkan', N = 'nilgiri', B = 'pamban', T = 'desert', S = 'kashmir', R = 'rajdhani', G = 'ganga', H = 'darjeeling', Q = 'deccan', SOUTH = [K, N, B, H, Q], PLAIN = [R, G], TOWN = [R, G, Q], ALL = [...SOUTH, ...PLAIN];
function sheet(px: number, route: string): Entry[] {
  const line = trainOf(ROUTES.find((q) => q.id === route)!.train), t = species(px), f = FOLK, u = northern(px);
  return [
    // name, texture px wide, metres wide, metres tall, painter
    ['palm0', 460, 9, 13, palm(0.7), [K, B, G, Q]], ['palm1', 460, 9, 14.5, palm(-0.9), [K, Q]], ['palm2', 420, 8, 11, palm(0.15), [K, N, B, ...TOWN]],
    ['mango', 860, 14, 12, t.mango, [K, N, H, ...TOWN]], ['rain', 960, 19, 13, t.rain, SOUTH], ['young', 560, 8, 8, t.young, ALL], ['neem', 720, 12, 12, t.neem, [K, N, B, T, ...TOWN]], ['gulmohar', 780, 13, 9.5, t.gulmohar, [K, Q]],
    ['oak', 430, 7, 12, t.oak, [N, H]], ['euca', 260, 6, 19, t.euca, [N, H]], ['casuarina', 260, 5, 12, t.casuarina, [B]], ['bamboo', 460, 8, 9, t.bamboo, [K, N, H, Q]], ['palmyra', 300, 6, 13, t.palmyra, [B]], ['areca', 340, 6, 11, t.areca, [N, H, Q]], ['heliconia', 260, 2.4, 2.1, t.heliconia, [K, N, H, Q]],
    ['banana', 300, 4.6, 4.6, banana, ALL], ['bush', 420, 3.6, 2.6, t.bush, ALL], ['grass', 220, 1.5, 1.05, blades([112, 146, 50]), ALL],
    ['house0', 760, 11.5, 7, villa([226, 222, 202], [34, 92, 108], ROOF), SOUTH], ['house1', 760, 11, 6.9, villa([104, 168, 172], [104, 52, 34], SLATE), SOUTH],
    ['house2', 760, 12, 7.2, villa([232, 182, 84], [40, 88, 66], ROOF), [K, B, Q]], ['house3', 760, 11.5, 7, villa([206, 112, 96], [240, 234, 214], SLATE), SOUTH], ['church', 360, 9, 10.5, church, [K, N, H]], ['temple', 280, 5, 9, temple, [K, N, H, Q]], ['gopuram', 460, 11, 20, gopuram, [B]],
    ['span', 560, 25, 6.4, span, [B]], ['washing', 300, 4.4, 2.1, washing, [K, N, B, T, S, Q, ...PLAIN]], ['pole', 60, 1.3, 8, pole], ['mast', 210, 3, 8.6, mast],
    ['bird0', 80, 1.5, 1.5, flier(1)], ['bird1', 80, 1.5, 1.5, flier(0.25)], ['bird2', 80, 1.5, 1.5, flier(-0.6)],
    ['lady0', 250, 1.25, 2.0, f.lady0, ALL], ['lady1', 250, 1.25, 2.0, f.lady1, ALL], ['lady2', 250, 1.25, 2.0, f.lady2, ALL], ['gent0', 250, 1.25, 2.05, f.gent0, SOUTH], ['gent1', 220, 1.1, 1.95, f.gent1, ALL],
    ['seller', 300, 1.25, 1.85, f.seller], ['porter', 260, 1.15, 2.2, f.porter], ['child0', 110, 0.8, 1.2, f.child0], ['child1', 110, 0.9, 1.25, f.child1], ['planters', 360, 4.6, 1.15, f.planters, [K, N, B, S, H, Q, ...PLAIN]],
    ['scooter', 220, 1.9, 1.75, f.scooter], ['rickshaw', 280, 2.8, 1.85, f.rickshaw], ['bus', 640, 10.5, 3.3, f.bus], ['coach', 1240, 21.5, 3.5, coach(line.body, line.band, line.line)], ['loco', 860, 16, 3.7, f.loco], ['gate', 300, 5.4, 1.5, f.gate], ['dog', 120, 0.95, 0.55, f.dog], ['cow', 260, 2.4, 1.65, f.cow, [K, N, B, T, H, ...TOWN]],
    ['egret', 80, 0.7, 0.95, egret, ALL], ['buffalo', 260, 2.9, 1.7, soft(buffalo), ALL], ['boat', 300, 7, 2.6, soft(boat), ALL], ['vallam', 420, 9, 4.6, vallam, SOUTH],
    ['khejri', 640, 10, 9, u.khejri, [T]], ['bush', 300, 3, 2.1, u.thorn, [T]], ['grass', 220, 1.5, 1.05, blades([176, 154, 92]), [T]], ['hut', 520, 8.5, 5, D.hut, [T]], ['haveli0', 560, 10, 9.5, D.haveli0, [T]], ['haveli1', 560, 10, 9.5, D.haveli1, [T]], ['chhatri', 320, 5, 6.4, D.chhatri, [T]], ['fort', 900, 96, 34, D.fort, [T]],
    ['camel', 420, 3.4, 3, D.camel, [T]], ['buffalo', 380, 5, 1.3, D.goats, [T]], ['lady0', 250, 1.25, 2.15, D.lady0, [T]], ['lady1', 250, 1.25, 2.15, D.lady1, [T]], ['lady2', 250, 1.25, 2.15, D.lady2, [T]], ['gent0', 230, 1.15, 1.95, D.gent0, [T]], ['gent1', 230, 1.15, 1.95, D.gent1, [T]],
    ['chinar', 880, 15, 14, u.chinar, [S]], ['poplar', 250, 4.4, 17, u.poplar, [S]], ['willow', 560, 9, 9, u.willow, [S]], ['apple', 440, 5.4, 4.8, u.apple, [S]], ['deodar', 420, 8, 18, u.deodar, [S]], ['bush', 380, 3.4, 2.4, u.alpine, [S]], ['grass', 220, 1.5, 1.05, blades([112, 138, 62]), [S]],
    ['chalet0', 560, 9.5, 9.5, V.chalet0, [S]], ['chalet1', 560, 9.5, 9.5, V.chalet1, [S]], ['chalet2', 560, 9.5, 9.5, V.chalet2, [S]], ['khanqah', 360, 9, 14, V.khanqah, [S]], ['buffalo', 380, 5, 1.3, V.sheep, [S]], ['cow', 380, 5, 1.3, V.sheep, [S]], ['boat', 420, 9, 3.6, V.shikara, [S]], ['vallam', 760, 24, 6.4, V.houseboat, [S]],
    ['lady0', 230, 1.2, 1.95, V.lady0, [S]], ['lady1', 230, 1.2, 1.95, V.lady1, [S]], ['lady2', 230, 1.2, 1.95, V.lady2, [S]], ['gent0', 230, 1.2, 2, V.gent0, [S]], ['gent1', 230, 1.2, 2, V.gent1, [S]],
    ['flat0', 540, 9, 8.4, M.flat0, TOWN], ['flat1', 540, 9, 6, M.flat1, TOWN], ['flat2', 540, 9.4, 8.6, M.flat2, TOWN], ['flat3', 540, 9.4, 6.2, M.flat3, TOWN], ['shikhara', 340, 6.5, 12.5, M.shikhara, TOWN],
    ['block0', 420, 17, 34, M.block0, [R, Q]], ['block1', 400, 15, 26, M.block1, [R, Q]], ['block2', 400, 20, 56, M.block2, [R, Q]], ['gent0', 230, 1.15, 1.95, D.gent2, PLAIN], ['vallam', 300, 7, 2.6, soft(boat), PLAIN],
    ['tin0', 540, 9.5, 9.5, M.tin0, [H]], ['tin1', 540, 9.5, 9.5, M.tin1, [H]], ['tin2', 540, 9.5, 9.5, M.tin2, [H]], ['gompa', 460, 12, 10, M.gompa, [H]], ['washing', 420, 7, 3, M.flags, [H]], ['deodar', 420, 8, 18, u.deodar, [H]],
    ['tomb', 760, 78, 38, M.tomb, PLAIN], ['bridge', 1280, 190, 38, M.cantilever, [G]], ['ghats', 1500, 120, 26, M.ghats, [G]], ['terminus', 1200, 104, 38, M.terminus, [Q]],
    ['lamp', 130, 1.5, 4.4, platformLamp], ['bench', 220, 2, 0.85, soft(bench)], ['stall', 620, 3.4, 2.9, stall],
    // Two station boards are repainted as the journey moves on.
    ['board0', 620, 4.6, 2.75, () => {}], ['board1', 620, 4.6, 2.75, () => {}],
  ];
}

export interface Atlas { canvas: HTMLCanvasElement; sprites: Record<string, Sprite>; }

/** Only what one railway passes, so that no more memory is used than it needs. */
export function buildAtlas(size: number, route: string): Atlas {
  const S = size, canvas = document.createElement('canvas'); canvas.width = canvas.height = S;
  const c = canvas.getContext('2d')!;
  const sprites: Record<string, Sprite> = {}, mine = (px: number) => sheet(px, route).map((d, i) => ({ d, i })).filter(({ d }) => !d[5] || d[5].includes(route)), plan = mine(1);
  // Shelves, tallest first, at the largest scale that fits the sheet.
  const pack = (k: number) => {
    let x = 4, y = 4, row = 0;
    const items = plan.map(({ d }, i) => { const w = Math.round(d[1] * k); return { i, w, h: Math.round((w * d[3]) / d[2]), x: 0, y: 0 }; }).sort((a, b) => b.h - a.h);
    for (const it of items) { if (x + it.w + 8 > S) { x = 4; y += row + 10; row = 0; } it.x = x; it.y = y; x += it.w + 10; row = Math.max(row, it.h); }
    return y + row <= S ? items : null;
  };
  let k = 1, items = pack(k); while (!items) items = pack((k -= 0.02));
  const defs = mine(k), H = Math.ceil((Math.max(...items.map((i) => i.y + i.h)) + 4) / 64) * 64; canvas.height = H;
  for (const { i, w, h, x, y } of items) {
    const { d, i: seed } = defs[i], own = document.createElement('canvas'); own.width = w; own.height = h; d[4](own.getContext('2d')!, w, h, rng(seed * 977 + 5)); c.drawImage(own, x, y);
    sprites[d[0]] = { uv: [x / S, y / H, w / S, h / H], w: d[2], h: d[3] };
  }
  return { canvas, sprites };
}
