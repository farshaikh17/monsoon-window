import type { Painter } from './atlas';
import { L, tree } from './flora';
import { head, man, sari, SKIN, strand, volume } from './folk';

type Ctx = CanvasRenderingContext2D;
type P = [number, number];
export const rgb = (c: number[], k = 1) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
export const shape = (c: Ctx, w: number, h: number, pts: P[], fill: string | CanvasGradient) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h))); c.closePath(); c.fill(); };
/** Left side in shade, right side in the sun. */
export const across = (c: Ctx, w: number, col: number[], a = 0.62, b = 1.06) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, rgb(col, a)); g.addColorStop(0.5, rgb(col, (a + b) / 2)); g.addColorStop(1, rgb(col, b)); return g; };
export const arch = (c: Ctx, x: number, y: number, ww: number, hh: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.moveTo(x, y + hh); c.lineTo(x, y + hh * 0.42); c.quadraticCurveTo(x + ww * 0.08, y + hh * 0.12, x + ww / 2, y); c.quadraticCurveTo(x + ww * 0.92, y + hh * 0.12, x + ww, y + hh * 0.42); c.lineTo(x + ww, y + hh); c.fill(); };
const SAND = [198, 158, 98], ROSE = [176, 98, 70];
export const GLOW = 'rgb(255,206,118)';

export function northern(px: number): Record<string, Painter> {
  const z = 1.55 * px;
  return {
    // The desert
    khejri: tree({ cy: 0.36, rx: 0.42, ry: 0.22, puffs: 26, size: [0.05, 0.085], trunk: 0.04, fork: 0.62, leaf: L([40, 50, 26], [104, 114, 60], [172, 170, 104], z * 0.7), count: 17000, bark: [112, 92, 72], hollow: 0.35 }),
    thorn: tree({ cy: 0.6, rx: 0.36, ry: 0.24, puffs: 15, size: [0.07, 0.12], trunk: 0.014, fork: 0.88, leaf: L([54, 58, 34], [122, 124, 76], [178, 172, 116], z * 0.8), count: 4600, bark: [122, 98, 70], hollow: 1 }),
    // The valley
    chinar: tree({ cy: 0.4, rx: 0.42, ry: 0.34, puffs: 40, size: [0.07, 0.115], trunk: 0.062, fork: 0.72, leaf: L([22, 40, 20], [80, 112, 44], [176, 182, 84], z * 1.15), count: 31000, bark: [150, 140, 122], accent: { leaf: L([96, 46, 14], [190, 106, 36], [230, 168, 64], z), share: 0.16 } }),
    poplar: tree({ cy: 0.45, rx: 0.27, ry: 0.43, puffs: 26, size: [0.09, 0.14], trunk: 0.045, fork: 0.9, leaf: L([28, 46, 22], [92, 122, 50], [178, 190, 94], z * 0.7), count: 13000, bark: [186, 180, 164], hollow: 1 }),
    willow: tree({ cy: 0.42, rx: 0.4, ry: 0.36, puffs: 28, size: [0.07, 0.11], trunk: 0.05, fork: 0.72, leaf: L([40, 56, 30], [118, 140, 72], [196, 204, 126], z * 0.7), count: 21000, hollow: 1 }),
    apple: tree({ cy: 0.42, rx: 0.4, ry: 0.32, puffs: 22, size: [0.08, 0.12], trunk: 0.04, fork: 0.72, leaf: L([26, 46, 24], [84, 118, 52], [172, 188, 98], z), count: 12500, accent: { leaf: L([110, 18, 16], [186, 38, 34], [224, 84, 62], z * 1.5), share: 0.14 } }),
    deodar,
    alpine: tree({ cy: 0.62, rx: 0.34, ry: 0.24, puffs: 15, size: [0.09, 0.13], trunk: 0.01, fork: 0.9, leaf: L([30, 46, 26], [88, 112, 54], [170, 180, 100], z * 0.8), count: 6000, hollow: 1 }),
  };
}

const deodar: Painter = (c, w, h, r) => {
  strand(c, h, w / 2, [[0, 0.1], [0, 1]], 0.02, 'rgb(74,58,46)');
  for (let j = 0; j < 26; j++) {
    const t = j / 25, y = h * (0.03 + t * 0.87), half = w * (0.03 + 0.45 * Math.pow(t, 0.85)) * (0.86 + r() * 0.2), n = 60 + ((t * 170) | 0);
    for (let i = 0; i < n; i++) {
      const u = (r() * 2 - 1) * (0.4 + r() * 0.6), x = w / 2 + u * half, yy = y + Math.abs(u) * h * 0.045 + (r() - 0.5) * h * 0.012, k = 0.36 + r() * 0.5 + (u > 0 ? 0.24 : 0) - (r() < 0.3 ? 0.2 : 0);
      c.strokeStyle = rgb([70, 104, 74], k * 1.3); c.lineWidth = w * 0.011; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + Math.sign(u) * w * 0.03, yy + h * (0.006 + r() * 0.012)); c.stroke();
    }
  }
};

/** Round mud huts with a thatched cap and a painted band. */
const hut: Painter = (c, w, h, r) => {
  for (const [x, s] of [[0.24, 0.8], [0.66, 1]] as const) {
    const hw = 0.2 * s, top = 1 - 0.42 * s; c.fillStyle = across(c, w * (x + hw), [186, 134, 88], 0.56, 1); c.fillRect((x - hw) * w, top * h, hw * 2 * w, (1 - top) * h);
    c.fillStyle = 'rgb(206,196,176)'; for (let i = 0; i < 14; i++) { const q = x - hw + (i / 14) * hw * 2; c.beginPath(); c.moveTo(q * w, 0.93 * h); c.lineTo((q + hw / 14) * w, 0.88 * h); c.lineTo((q + hw / 7) * w, 0.93 * h); c.fill(); } c.fillRect((x - hw) * w, 0.94 * h, hw * 2 * w, 0.012 * h);
    c.fillStyle = 'rgb(48,30,22)'; c.fillRect((x - 0.035 * s) * w, (1 - 0.3 * s) * h, 0.075 * s * w, 0.3 * s * h);
    const peak = top - 0.42 * s; for (let i = 0; i < 420; i++) { const u = r() * 2 - 1, v = r(), ex = x + u * hw * 1.32 * v; c.strokeStyle = rgb([176, 146, 92], 0.5 + r() * 0.42 + u * 0.12); c.lineWidth = w * 0.004; c.beginPath(); c.moveTo((x + u * hw * 1.32 * Math.max(0, v - 0.24)) * w, (peak + Math.max(0, v - 0.24) * (top - peak + 0.05)) * h); c.lineTo(ex * w, (peak + v * (top - peak + 0.05) + (1 - Math.abs(u)) * 0.012) * h); c.stroke(); }
  }
};
/** A sandstone town house: carved balconies over a plain wall. */
const haveli = (stone: number[]): Painter => (c, w, h, r) => {
  c.fillStyle = across(c, w, stone, 0.55, 0.98); c.fillRect(w * 0.06, h * 0.2, w * 0.88, h * 0.8); c.fillRect(w * 0.3, h * 0.1, w * 0.4, h * 0.12);
  for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '70,40,20' : '250,220,170'},${r() * 0.09})`; c.fillRect(w * (0.06 + r() * 0.86), h * (0.2 + r() * 0.8), w * 0.04 * r(), h * 0.014); }
  for (let i = 0; i < 15; i++) { c.fillStyle = rgb(stone, 0.62 + i * 0.02); arch(c, w * (0.06 + i * 0.0586), h * 0.165, w * 0.05, h * 0.045, rgb(stone, 0.6 + i * 0.024)); }
  for (const y of [0.3, 0.58]) for (const x of [0.12, 0.4, 0.68]) {
    c.fillStyle = rgb(stone, 0.44); c.fillRect(w * (x - 0.012), h * (y + 0.2), w * 0.225, h * 0.02); c.fillStyle = rgb(stone, 1.02); c.fillRect(w * (x - 0.02), h * (y - 0.03), w * 0.24, h * 0.022); c.fillRect(w * (x - 0.012), h * (y + 0.125), w * 0.224, h * 0.075);
    for (let i = 0; i < 3; i++) arch(c, w * (x + i * 0.068), h * y, w * 0.056, h * 0.12, i === 1 ? GLOW : 'rgb(62,38,28)'); c.fillStyle = rgb(stone, 0.6); for (let i = 0; i < 9; i++) c.fillRect(w * (x + i * 0.0225), h * (y + 0.14), w * 0.01, h * 0.045);
  }
  arch(c, w * 0.43, h * 0.82, w * 0.14, h * 0.18, 'rgb(70,42,28)');
};
/** Four pillars and a dome: a memorial, or a place to wait out the heat. */
const chhatri: Painter = (c, w, h) => {
  c.fillStyle = across(c, w, ROSE); c.fillRect(w * 0.06, h * 0.86, w * 0.88, h * 0.14); c.fillRect(w * 0.12, h * 0.8, w * 0.76, h * 0.07); for (const x of [0.17, 0.36, 0.58, 0.77]) c.fillRect(w * x, h * 0.46, w * 0.06, h * 0.35); c.fillRect(w * 0.08, h * 0.41, w * 0.84, h * 0.05); c.fillRect(w * 0.14, h * 0.35, w * 0.72, h * 0.07);
  c.beginPath(); c.moveTo(w * 0.18, h * 0.36); c.bezierCurveTo(w * 0.12, h * 0.14, w * 0.4, h * 0.13, w * 0.5, h * 0.05); c.bezierCurveTo(w * 0.6, h * 0.13, w * 0.88, h * 0.14, w * 0.82, h * 0.36); c.fill(); c.fillRect(w * 0.488, 0, w * 0.024, h * 0.08);
  c.strokeStyle = 'rgba(40,14,8,.25)'; c.lineWidth = w * 0.008; for (const k of [-0.24, -0.12, 0, 0.12, 0.24]) { c.beginPath(); c.moveTo(w * 0.5, h * 0.06); c.quadraticCurveTo(w * (0.5 + k * 1.25), h * 0.17, w * (0.5 + k), h * 0.36); c.stroke(); } volume(c, w, h, 0.5);
};
/** A hill fort: round bastions along a cliff, with palaces and temple spires crowded inside. */
const fort: Painter = (c, w, h, r) => {
  c.beginPath(); c.moveTo(0, h); c.bezierCurveTo(w * 0.06, h * 0.8, w * 0.08, h * 0.66, w * 0.14, h * 0.6); c.lineTo(w * 0.88, h * 0.58); c.bezierCurveTo(w * 0.93, h * 0.7, w * 0.95, h * 0.86, w, h); c.fillStyle = across(c, w, [176, 138, 92], 0.6, 0.98); c.fill();
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(80,48,24,${r() * 0.2})`; const x = r(); c.fillRect(w * (0.08 + x * 0.84), h * (0.62 + r() * 0.36), w * 0.004, h * 0.09 * r()); }
  for (let i = 0; i < 26; i++) { const x = 0.17 + r() * 0.62, t = 0.12 + r() * 0.2, ww = 0.03 + r() * 0.06; c.fillStyle = rgb(SAND, 0.6 + (x - 0.1) * 0.42 + r() * 0.08); c.fillRect(w * x, h * t, w * ww, h * 0.4); for (let j = 0; j < 5; j++) arch(c, w * (x + ww * (0.1 + (j % 3) * 0.3)), h * (t + 0.05 + (j >> 1) * 0.07), w * ww * 0.2, h * 0.04, r() < 0.3 ? GLOW : 'rgb(74,44,28)'); }
  for (const [x, t] of [[0.36, 0.02], [0.44, 0.08], [0.7, 0.05]]) { c.fillStyle = rgb(SAND, 0.9); c.beginPath(); c.moveTo(w * (x - 0.018), h * 0.34); c.quadraticCurveTo(w * (x - 0.016), h * (t + 0.1), w * x, h * t); c.quadraticCurveTo(w * (x + 0.016), h * (t + 0.1), w * (x + 0.018), h * 0.34); c.fill(); }
  c.fillStyle = across(c, w, SAND, 0.58, 0.96); c.fillRect(w * 0.12, h * 0.42, w * 0.77, h * 0.2);
  for (let i = 0; i < 17; i++) { const x = 0.1 + i * 0.0475, g = c.createLinearGradient(w * x, 0, w * (x + 0.036), 0), k = 0.62 + i * 0.022; g.addColorStop(0, rgb(SAND, k * 0.76)); g.addColorStop(0.7, rgb(SAND, Math.min(1, k * 1.1))); g.addColorStop(1, rgb(SAND, k * 0.8)); c.fillStyle = g; c.beginPath(); c.moveTo(w * x, h * 0.39); c.lineTo(w * (x + 0.036), h * 0.39); c.lineTo(w * (x + 0.041), h * 0.67); c.lineTo(w * (x - 0.005), h * 0.67); c.fill(); for (let j = 0; j < 4; j++) c.fillRect(w * (x + j * 0.0096), h * 0.372, w * 0.006, h * 0.03); }
};
const camel: Painter = (c, w, h) => {
  const col = 'rgb(176,128,80)', leg = (x: number, k: number, to: number) => strand(c, h, w * x, [[0, 0.5], [k, 0.74], [to, 0.985]], 0.042, k > 0 ? 'rgb(140,98,60)' : col); leg(0.3, 0.02, 0.05); leg(0.66, 0.02, 0.06); leg(0.24, -0.01, -0.03); leg(0.61, -0.01, -0.02);
  c.fillStyle = col; c.beginPath(); c.moveTo(w * 0.17, h * 0.5); c.bezierCurveTo(w * 0.18, h * 0.32, w * 0.3, h * 0.32, w * 0.36, h * 0.3); c.bezierCurveTo(w * 0.41, h * 0.12, w * 0.5, h * 0.13, w * 0.54, h * 0.3); c.bezierCurveTo(w * 0.62, h * 0.33, w * 0.7, h * 0.36, w * 0.73, h * 0.44); c.bezierCurveTo(w * 0.7, h * 0.62, w * 0.24, h * 0.64, w * 0.17, h * 0.5); c.fill();
  c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = h * 0.075; c.beginPath(); c.moveTo(w * 0.69, h * 0.44); c.bezierCurveTo(w * 0.8, h * 0.56, w * 0.8, h * 0.3, w * 0.85, h * 0.14); c.stroke(); c.lineWidth = h * 0.062; c.beginPath(); c.moveTo(w * 0.85, h * 0.12); c.lineTo(w * 0.945, h * 0.155); c.stroke(); c.lineWidth = h * 0.018; c.beginPath(); c.moveTo(w * 0.17, h * 0.45); c.lineTo(w * 0.13, h * 0.66); c.stroke();
  // saddle cloth, tassels and a bell
  c.fillStyle = 'rgb(170,34,44)'; c.beginPath(); c.moveTo(w * 0.33, h * 0.3); c.bezierCurveTo(w * 0.4, h * 0.1, w * 0.5, h * 0.11, w * 0.56, h * 0.31); c.lineTo(w * 0.55, h * 0.52); c.lineTo(w * 0.35, h * 0.52); c.fill(); for (let i = 0; i < 9; i++) { c.fillStyle = ['rgb(214,164,52)', 'rgb(36,112,112)', 'rgb(206,196,180)'][i % 3]; c.fillRect(w * (0.352 + i * 0.022), h * 0.49, w * 0.014, h * 0.07); c.beginPath(); c.arc(w * (0.36 + i * 0.022), h * 0.4, h * 0.011, 0, 7); c.fill(); }
  c.fillStyle = 'rgb(214,164,52)'; c.beginPath(); c.arc(w * 0.795, h * 0.44, h * 0.02, 0, 7); c.fill(); c.fillStyle = 'rgb(30,20,16)'; c.beginPath(); c.arc(w * 0.872, h * 0.118, h * 0.008, 0, 7); c.fill(); volume(c, w, h, 0.9);
};
const flock = (body: number[], face: number[], wool: boolean): Painter => (c, w, h, r) => {
  for (let i = 0; i < 6; i++) { const x = w * (0.1 + i * 0.155), y = h * (0.5 + (i % 2) * 0.09), s = h * 0.3, k = 0.8 + r() * 0.25; for (const q of [-0.42, -0.2, 0.3, 0.5]) { c.fillStyle = rgb(face, 0.8); c.fillRect(x + q * s, y + s * 0.2, s * 0.1, h * 0.98 - y - s * 0.2 - (i % 2 ? 0 : h * 0.04)); } c.fillStyle = rgb(i % 3 === 1 && !wool ? [70, 54, 44] : body, k); c.beginPath(); c.ellipse(x, y, s * 0.68, s * (wool ? 0.5 : 0.38), 0, 0, 7); c.fill(); c.fillStyle = rgb(face, k); c.beginPath(); c.ellipse(x + s * 0.76, y + (i % 3 ? s * 0.35 : -s * 0.3), s * 0.26, s * 0.17, i % 3 ? 0.7 : -0.1, 0, 7); c.fill(); } volume(c, w, h, 0.8);
};
/** A woman of the desert with brass pots on her head. */
const bearer = (skirt: string, veil: string, trim: string): Painter => (c, w, h) => {
  const x = w * 0.5, s = SKIN[1]; c.save(); c.translate(0, h * 0.17); c.scale(1, 0.83); sari(c, h, x, skirt, trim, veil, 1); c.fillStyle = skirt; c.beginPath(); c.moveTo(x - 0.06 * h, 0.45 * h); c.quadraticCurveTo(x - 0.14 * h, 0.7 * h, x - 0.17 * h, 0.955 * h); c.lineTo(x + 0.16 * h, 0.955 * h); c.quadraticCurveTo(x + 0.13 * h, 0.7 * h, x + 0.055 * h, 0.45 * h); c.fill(); for (const y of [0.93, 0.88]) { c.fillStyle = trim; c.fillRect(x - 0.155 * h, y * h, 0.305 * h, 0.013 * h); }
  c.fillStyle = s; c.fillRect(x - 0.016 * h, 0.2 * h, 0.032 * h, 0.05 * h); head(c, h, x, 0.17, s, 'bun', 0.05); c.fillStyle = veil; c.beginPath(); c.moveTo(x + 0.03 * h, 0.12 * h); c.bezierCurveTo(x - 0.03 * h, 0.07 * h, x - 0.09 * h, 0.12 * h, x - 0.075 * h, 0.24 * h); c.bezierCurveTo(x - 0.11 * h, 0.4 * h, x - 0.1 * h, 0.55 * h, x - 0.085 * h, 0.62 * h); c.lineTo(x - 0.01 * h, 0.6 * h); c.lineTo(x - 0.02 * h, 0.24 * h); c.fill(); strand(c, h, x, [[0.06, 0.29], [0.13, 0.18], [0.07, 0.06]], 0.03, s); c.restore();
  for (const [y, q] of [[0.185, 0.062], [0.1, 0.05]]) { const g = c.createLinearGradient(x - q * h, 0, x + q * h, 0); g.addColorStop(0, 'rgb(110,70,24)'); g.addColorStop(0.7, 'rgb(208,164,76)'); g.addColorStop(1, 'rgb(150,104,40)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y * h, q * h, q * 0.72 * h, 0, 0, 7); c.fill(); c.fillRect(x - q * 0.55 * h, (y - q) * h, q * 1.1 * h, q * 0.4 * h); } volume(c, w, h, 0.7);
};
const turbaned = (col: string): Painter => (c, w, h) => { const x = w * 0.48, s = SKIN[1]; strand(c, h, x, [[-0.07, 0.29], [-0.1, 0.42], [-0.08, 0.53]], 0.036, 'rgb(204,198,184)'); man(c, h, x, 'rgb(212,206,192)', 'rgb(200,194,180)', s, true); c.fillStyle = s; c.fillRect(x - 0.016 * h, 0.2 * h, 0.032 * h, 0.06 * h); head(c, h, x, 0.18, s, 'man', 0.052); c.fillStyle = col; c.beginPath(); c.ellipse(x, 0.145 * h, 0.066 * h, 0.036 * h, -0.14, 0, 7); c.fill(); c.beginPath(); c.ellipse(x - 0.012 * h, 0.122 * h, 0.05 * h, 0.03 * h, 0.12, 0, 7); c.fill(); strand(c, h, x, [[-0.05, 0.15], [-0.08, 0.3]], 0.022, col); c.fillStyle = 'rgb(30,24,22)'; c.fillRect(x + 0.005 * h, 0.2 * h, 0.03 * h, 0.008 * h); strand(c, h, x, [[0.07, 0.29], [0.11, 0.42], [0.13, 0.5]], 0.036, 'rgb(212,206,192)'); strand(c, h, x, [[0.135, 0.3], [0.14, 0.97]], 0.011, 'rgb(98,70,44)'); volume(c, w, h, 0.8); };
/** The long woollen pheran, with hands kept warm inside it. */
const pheran = (col: string, trim: string, woman: string | null): Painter => (c, w, h) => {
  const x = w * 0.48, s = SKIN[2]; for (const k of [-1, 1]) { strand(c, h, x, [[0.03 * k, 0.76], [0.035 * k, 0.95]], 0.05, 'rgb(60,56,58)'); strand(c, h, x, [[0.035 * k, 0.965], [0.035 * k + 0.03, 0.968]], 0.028, 'rgb(34,28,26)'); }
  c.fillStyle = col; c.beginPath(); c.moveTo(x - 0.075 * h, 0.265 * h); c.quadraticCurveTo(x, 0.235 * h, x + 0.075 * h, 0.265 * h); c.quadraticCurveTo(x + 0.115 * h, 0.5 * h, x + 0.12 * h, 0.82 * h); c.lineTo(x - 0.12 * h, 0.82 * h); c.quadraticCurveTo(x - 0.115 * h, 0.5 * h, x - 0.075 * h, 0.265 * h); c.fill(); strand(c, h, x, [[-0.075, 0.3], [-0.125, 0.46], [-0.05, 0.54]], 0.05, col); strand(c, h, x, [[0.075, 0.3], [0.125, 0.46], [0.03, 0.55]], 0.05, col);
  c.strokeStyle = trim; c.lineWidth = 0.012 * h; c.beginPath(); c.moveTo(x, 0.26 * h); c.lineTo(x, 0.44 * h); c.moveTo(x - 0.118 * h, 0.808 * h); c.lineTo(x + 0.118 * h, 0.808 * h); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 0.005 * h; for (const k of [-0.05, 0.03, 0.07]) { c.beginPath(); c.moveTo(x + k * 0.5 * h, 0.56 * h); c.lineTo(x + k * h, 0.8 * h); c.stroke(); }
  c.fillStyle = s; c.fillRect(x - 0.016 * h, 0.2 * h, 0.032 * h, 0.06 * h); head(c, h, x, 0.18, s, 'man', 0.052); if (woman) { c.fillStyle = woman; c.beginPath(); c.moveTo(x + 0.035 * h, 0.14 * h); c.bezierCurveTo(x + 0.01 * h, 0.1 * h, x - 0.07 * h, 0.11 * h, x - 0.065 * h, 0.2 * h); c.lineTo(x - 0.085 * h, 0.36 * h); c.lineTo(x + 0.03 * h, 0.3 * h); c.lineTo(x - 0.005 * h, 0.22 * h); c.quadraticCurveTo(x - 0.02 * h, 0.16 * h, x + 0.035 * h, 0.14 * h); c.fill(); } else { c.fillStyle = trim; c.beginPath(); c.ellipse(x, 0.14 * h, 0.05 * h, 0.026 * h, 0, 0, 7); c.fill(); } volume(c, w, h, 0.8);
};
/** A tall valley house: brick and timber under a steep tin roof. */
export const chalet = (roof: number[], wall: number[]): Painter => (c, w, h, r) => {
  c.fillStyle = 'rgb(96,92,86)'; c.fillRect(w * 0.12, h * 0.9, w * 0.76, h * 0.1); c.fillStyle = across(c, w, wall, 0.6, 1); c.fillRect(w * 0.12, h * 0.42, w * 0.76, h * 0.5); for (let j = 0; j < 22; j++) { c.fillStyle = `rgba(40,16,10,${0.1 + r() * 0.08})`; c.fillRect(w * 0.12, h * (0.43 + j * 0.022), w * 0.76, h * 0.003); }
  c.fillStyle = 'rgb(76,52,36)'; for (const y of [0.42, 0.655, 0.895]) c.fillRect(w * 0.11, h * y, w * 0.78, h * 0.02); for (const x of [0.12, 0.37, 0.61, 0.865]) c.fillRect(w * x, h * 0.42, w * 0.014, h * 0.48);
  for (const y of [0.48, 0.72]) for (const x of [0.18, 0.43, 0.68]) { if (y > 0.6 && x === 0.43) { c.fillStyle = 'rgb(58,38,28)'; c.fillRect(w * 0.44, h * 0.71, w * 0.12, h * 0.19); continue; } c.fillStyle = 'rgb(206,198,180)'; c.fillRect(w * (x - 0.008), h * (y - 0.012), w * 0.146, h * 0.144); c.fillStyle = GLOW; c.fillRect(w * x, h * y, w * 0.13, h * 0.12); c.fillStyle = 'rgb(70,46,32)'; for (const k of [0.33, 0.66]) c.fillRect(w * (x + 0.13 * k - 0.002), h * y, w * 0.005, h * 0.12); c.fillRect(w * x, h * (y + 0.056), w * 0.13, h * 0.007); }
  shape(c, w, h, [[0.03, 0.45], [0.2, 0.06], [0.8, 0.06], [0.97, 0.45]], across(c, w, roof, 0.68, 1.02)); c.strokeStyle = 'rgba(20,10,10,.24)'; c.lineWidth = w * 0.003; for (let i = 1; i < 26; i++) { const t = i / 26; c.beginPath(); c.moveTo(w * (0.2 + t * 0.6), h * 0.06); c.lineTo(w * (0.03 + t * 0.94), h * 0.45); c.stroke(); }
  shape(c, w, h, [[0.4, 0.3], [0.5, 0.13], [0.6, 0.3]], rgb(roof, 1.1)); c.fillStyle = GLOW; c.fillRect(w * 0.465, h * 0.22, w * 0.07, h * 0.075); c.fillStyle = rgb(roof, 0.5); c.fillRect(w * 0.03, h * 0.44, w * 0.94, h * 0.014);
};
/** A wooden shrine in the valley's manner: stacked roofs and a slender spire. */
const khanqah: Painter = (c, w, h) => {
  c.fillStyle = across(c, w, [146, 104, 70]); c.fillRect(w * 0.16, h * 0.62, w * 0.68, h * 0.38); c.fillRect(w * 0.27, h * 0.43, w * 0.46, h * 0.12); for (let i = 0; i < 6; i++) arch(c, w * (0.195 + i * 0.105), h * 0.69, w * 0.075, h * 0.15, i % 2 ? GLOW : 'rgb(52,34,26)'); c.fillStyle = 'rgb(46,30,24)'; c.fillRect(w * 0.44, h * 0.86, w * 0.12, h * 0.14);
  for (const [y, a, b] of [[0.63, 0.46, 0.3], [0.44, 0.3, 0.13]]) shape(c, w, h, [[0.5 - a, y], [0.5 - b, y - 0.1], [0.5 + b, y - 0.1], [0.5 + a, y]], across(c, w, [84, 110, 92], 0.66, 1.06)); c.fillStyle = across(c, w, [146, 104, 70]); c.fillRect(w * 0.42, h * 0.26, w * 0.16, h * 0.09); shape(c, w, h, [[0.39, 0.27], [0.5, 0.03], [0.61, 0.27]], across(c, w, [84, 110, 92], 0.7, 1.1)); c.fillStyle = 'rgb(204,164,70)'; c.fillRect(w * 0.492, 0, w * 0.016, h * 0.06);
};
/** The flat, canopied boat of the lakes. */
const shikara: Painter = (c, w, h) => {
  c.fillStyle = 'rgb(122,80,48)'; c.beginPath(); c.moveTo(0, h * 0.62); c.quadraticCurveTo(w * 0.5, h * 1.02, w, h * 0.58); c.quadraticCurveTo(w * 0.86, h, w * 0.5, h); c.quadraticCurveTo(w * 0.14, h, 0, h * 0.62); c.fill(); for (const x of [0.32, 0.45, 0.58, 0.7]) { c.fillStyle = 'rgb(150,104,52)'; c.fillRect(w * x, h * 0.26, w * 0.01, h * 0.58); }
  shape(c, w, h, [[0.27, 0.3], [0.33, 0.12], [0.7, 0.12], [0.76, 0.3]], 'rgb(186,48,44)'); c.fillStyle = 'rgb(208,170,64)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(w * (0.285 + i * 0.0355), h * 0.31, w * 0.013, 0, Math.PI); c.fill(); } c.fillStyle = 'rgb(38,104,116)'; c.fillRect(w * 0.34, h * 0.62, w * 0.36, h * 0.13); for (let i = 0; i < 16; i++) { c.fillStyle = ['rgb(206,60,86)', 'rgb(206,170,50)', 'rgb(206,200,190)', 'rgb(134,70,144)'][i % 4]; c.beginPath(); c.arc(w * (0.78 + (i % 6) * 0.018), h * (0.68 - (i % 3) * 0.045), w * 0.011, 0, 7); c.fill(); }
  const u = h * 0.62, x = w * 0.15; c.save(); c.translate(0, h * 0.14); strand(c, u, x, [[0, 0.32], [0.02, 0.78]], 0.17, 'rgb(94,82,70)'); head(c, u, x, 0.2, SKIN[2], 'cap', 0.07); strand(c, u, x, [[0.04, 0.38], [0.18, 0.56]], 0.06, 'rgb(94,82,70)'); strand(c, u, x, [[0.12, 0.3], [0.26, 1.2]], 0.024, 'rgb(150,112,66)'); c.restore(); volume(c, w, h, 0.6);
};
const houseboat: Painter = (c, w, h) => {
  c.fillStyle = 'rgb(82,54,36)'; c.beginPath(); c.moveTo(0, h * 0.78); c.lineTo(w, h * 0.78); c.lineTo(w * 0.95, h); c.lineTo(w * 0.05, h); c.fill(); c.fillStyle = across(c, w, [150, 104, 64]); c.fillRect(w * 0.13, h * 0.28, w * 0.83, h * 0.52); for (let i = 0; i < 7; i++) { c.fillStyle = 'rgb(96,62,38)'; c.fillRect(w * (0.27 + i * 0.096), h * 0.36, w * 0.07, h * 0.3); c.fillStyle = GLOW; c.fillRect(w * (0.277 + i * 0.096), h * 0.385, w * 0.056, h * 0.25); c.fillStyle = 'rgb(96,62,38)'; c.fillRect(w * (0.303 + i * 0.096), h * 0.38, w * 0.005, h * 0.26); }
  for (let i = 0; i < 4; i++) c.fillRect(w * (0.03 + i * 0.034), h * 0.3, w * 0.009, h * 0.5); c.fillStyle = 'rgb(164,118,76)'; c.fillRect(w * 0.01, h * 0.2, w * 0.97, h * 0.1); for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(w * (0.022 + i * 0.0243), h * 0.3, w * 0.011, 0, Math.PI); c.fill(); } c.fillStyle = 'rgb(196,188,170)'; c.fillRect(w * 0.3, h * 0.06, w * 0.44, h * 0.03); for (let i = 0; i < 6; i++) c.fillRect(w * (0.3 + i * 0.086), h * 0.06, w * 0.006, h * 0.16); volume(c, w, h, 0.5);
};

export const DESERT: Record<string, Painter> = {
  hut, haveli0: haveli(SAND), haveli1: haveli(ROSE), chhatri, fort, camel, goats: flock([164, 142, 118], [104, 78, 58], false),
  lady0: bearer('rgb(196,42,58)', 'rgb(208,150,40)', 'rgb(206,188,120)'), lady1: bearer('rgb(38,110,116)', 'rgb(190,48,92)', 'rgb(206,170,70)'), lady2: bearer('rgb(190,112,34)', 'rgb(132,42,92)', 'rgb(206,196,170)'), gent0: turbaned('rgb(196,44,40)'), gent1: turbaned('rgb(206,158,40)'), gent2: turbaned('rgb(214,206,190)'),
};
export const VALE: Record<string, Painter> = {
  chalet0: chalet([148, 62, 52], [156, 92, 68]), chalet1: chalet([66, 104, 98], [178, 154, 122]), chalet2: chalet([116, 122, 128], [140, 84, 62]), khanqah, sheep: flock([206, 198, 182], [70, 58, 50], true), shikara, houseboat,
  lady0: pheran('rgb(150,36,60)', 'rgb(206,170,84)', 'rgb(206,190,166)'), lady1: pheran('rgb(40,96,108)', 'rgb(206,190,150)', 'rgb(176,70,60)'), lady2: pheran('rgb(98,58,116)', 'rgb(206,170,84)', 'rgb(120,150,130)'), gent0: pheran('rgb(98,84,70)', 'rgb(60,50,44)', null), gent1: pheran('rgb(70,78,86)', 'rgb(196,188,172)', null),
};
