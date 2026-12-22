import type { Painter } from './atlas';

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];
/** Shadow, body and sunlit tip of a leaf. */
interface Leaf { dark: RGB; mid: RGB; tip: RGB; size: number }
const LIGHT = [0.42, -0.74, 0.52];
const mix = (a: RGB, b: RGB, t: number) => `rgb(${(a[0] + (b[0] - a[0]) * t) | 0},${(a[1] + (b[1] - a[1]) * t) | 0},${(a[2] + (b[2] - a[2]) * t) | 0})`;
const ramp = (l: Leaf) => Array.from({ length: 28 }, (_, i) => { const t = i / 27; return t < 0.55 ? mix(l.dark, l.mid, t / 0.55) : mix(l.mid, l.tip, (t - 0.55) / 0.45); });

interface Puff { x: number; y: number; z: number; r: number }
/** Leaves over a ball of foliage, each lit by where it faces and where its ball sits in the crown. */
function leaves(c: Ctx, puffs: Puff[], cx: number, cy: number, rx: number, ry: number, leaf: Leaf, n: number, r: () => number, accent?: { leaf: Leaf; share: number }) {
  const a = ramp(leaf), b = accent ? ramp(accent.leaf) : a, area = puffs.reduce((s, p) => s + p.r * p.r, 0);
  for (const p of [...puffs].sort((m, k) => m.z - k.z || k.y - m.y)) {
    const px = (p.x - cx) / rx, py = (p.y - cy) / ry, out = Math.max(0, px * LIGHT[0] + py * LIGHT[1] + p.z * LIGHT[2]), k = Math.round((n * 0.8 * p.r * p.r) / area);
    // a dark, ragged heart so that no sky shows through
    const deep = c.createRadialGradient(p.x, p.y, p.r * 0.2, p.x, p.y, p.r * 1.02), v0 = Math.max(0.02, Math.min(0.6, 0.08 + 0.34 * out)), rgb = a[(v0 * 28) | 0]; deep.addColorStop(0, rgb); deep.addColorStop(0.72, rgb); deep.addColorStop(1, rgb.replace('rgb(', 'rgba(').replace(')', ',0)')); c.fillStyle = deep; c.beginPath(); c.ellipse(p.x, p.y, p.r * 1.02, p.r * 0.9, 0, 0, 7); c.fill();
    for (let i = 0; i < k; i++) {
      const t = r() * Math.PI * 2, q = Math.sqrt(r()), nx = Math.cos(t) * q, ny = Math.sin(t) * q, nz = Math.sqrt(1 - q * q), face = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
      let v = 0.20 + 0.46 * Math.max(0, face) + 0.34 * out + (r() - 0.5) * 0.42 - (ny > 0.35 ? 0.12 : 0) + p.z * 0.08; v = Math.max(0, Math.min(0.999, v));
      c.fillStyle = (accent && r() < accent.share * (0.35 + face + out) ? b : a)[(v * 28) | 0];
      const s = leaf.size * (1.2 + r() * 1.6), wob = 1.02 + (r() - 0.5) * 0.34;
      c.beginPath(); c.ellipse(p.x + nx * p.r * wob, p.y + ny * p.r * 0.86 * wob, s, s * 0.48, r() * 3.1, 0, 6.3); c.fill();
    }
  }
}
function limb(c: Ctx, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, bend: number, col: RGB) {
  const n = 14, mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2; let px = x0, py = y0;
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * x0 + 2 * u * t * mx + t * t * x1, y = u * u * y0 + 2 * u * t * my + t * t * y1, w = w0 + (w1 - w0) * t;
    c.lineCap = 'round'; c.strokeStyle = mix([col[0] * 0.5, col[1] * 0.5, col[2] * 0.5], col, 0.35); c.lineWidth = w; c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke();
    c.strokeStyle = mix(col, [200, 190, 170], 0.22); c.lineWidth = w * 0.3; c.beginPath(); c.moveTo(px + w * 0.22, py); c.lineTo(x + w * 0.22, y); c.stroke(); px = x; py = y;
  }
}
interface Shape { cy: number; rx: number; ry: number; puffs: number; size: [number, number]; trunk: number; fork: number; leaf: Leaf; count: number; bark?: RGB; accent?: { leaf: Leaf; share: number }; hollow?: number; cone?: boolean }
export const tree = (s: Shape): Painter => (c, w, h, r) => {
  const cx = w / 2, cy = h * s.cy, rx = w * s.rx, ry = h * s.ry, bark = s.bark ?? [104, 88, 72], puffs: Puff[] = [];
  for (let i = 0; i < s.puffs; i++) {
    const t = (i + r() * 0.8) * 2.39996, q = Math.pow((i + 0.5) / s.puffs, 0.5) * (1 - r() * 0.12); let x = Math.cos(t) * q, y = Math.sin(t) * q;
    if (y > 0) y *= s.hollow ?? 0.62; if (s.cone) x *= 0.22 + 0.78 * (y + 1) * 0.5;
    puffs.push({ x: cx + x * rx, y: cy + y * ry, z: Math.sqrt(Math.max(0, 1 - q * q)) * (r() < 0.3 ? -0.6 : 1), r: w * 1.28 * (s.size[0] + r() * (s.size[1] - s.size[0])) });
  }
  const fx = cx + (r() - 0.5) * w * 0.05, fy = h * s.fork, tw = w * s.trunk;
  for (const p of puffs) if (p.z < 0.75) limb(c, fx, fy + h * 0.02, p.x, p.y + p.r * 0.3, tw * 0.42, tw * 0.1, (p.x - fx) * -0.22, bark);
  limb(c, cx, h * 1.01, fx, fy, tw * 1.25, tw * 0.8, (r() - 0.5) * w * 0.04, bark); for (const k of [-1, 1]) limb(c, cx + k * tw * 0.9, h * 1.01, cx, h * 0.93, tw * 0.5, tw * 0.4, 0, bark);
  leaves(c, puffs, cx, cy, rx, ry, s.leaf, s.count, r, s.accent);
};

const mango: Leaf = { dark: [14, 30, 18], mid: [48, 84, 34], tip: [132, 156, 66], size: 0 };
export const L = (dark: RGB, mid: RGB, tip: RGB, size: number): Leaf => ({ dark, mid, tip, size });
/** Leaf sizes below are in pixels of the finished sheet, so foliage stays fine at any scale. */
export function species(px: number): Record<string, Painter> {
  const z = 1.55 * px;
  return {
    mango: tree({ cy: 0.45, rx: 0.37, ry: 0.32, puffs: 34, size: [0.07, 0.12], trunk: 0.05, fork: 0.7, leaf: { ...mango, size: z * 1.15 }, count: 31500 }),
    rain: tree({ cy: 0.38, rx: 0.41, ry: 0.23, puffs: 38, size: [0.055, 0.095], trunk: 0.042, fork: 0.64, leaf: L([20, 38, 20], [70, 104, 42], [164, 180, 84], z), count: 28500, hollow: 0.4 }),
    young: tree({ cy: 0.43, rx: 0.33, ry: 0.32, puffs: 22, size: [0.09, 0.14], trunk: 0.034, fork: 0.72, leaf: L([24, 44, 20], [88, 122, 44], [178, 194, 88], z * 1.1), count: 18000 }),
    gulmohar: tree({ cy: 0.36, rx: 0.43, ry: 0.22, puffs: 34, size: [0.05, 0.09], trunk: 0.036, fork: 0.62, leaf: L([24, 44, 22], [78, 112, 46], [160, 176, 84], z * 0.9), count: 24000, hollow: 0.35, accent: { leaf: L([92, 22, 14], [206, 62, 26], [250, 142, 58], z), share: 1.1 } }),
    neem: tree({ cy: 0.4, rx: 0.37, ry: 0.34, puffs: 30, size: [0.06, 0.1], trunk: 0.034, fork: 0.7, leaf: L([26, 40, 22], [84, 104, 48], [168, 174, 96], z * 0.8), count: 25500 }),
    oak: tree({ cy: 0.42, rx: 0.4, ry: 0.4, puffs: 26, size: [0.09, 0.15], trunk: 0.045, fork: 0.86, leaf: L([24, 42, 32], [84, 112, 78], [176, 190, 146], z * 0.8), count: 16500, bark: [150, 144, 132], cone: true, hollow: 1 }),
    euca: tree({ cy: 0.27, rx: 0.36, ry: 0.23, puffs: 15, size: [0.09, 0.15], trunk: 0.05, fork: 0.42, leaf: L([32, 50, 44], [92, 116, 92], [176, 190, 158], z * 0.75), count: 12000, bark: [206, 196, 178], hollow: 1 }),
    casuarina: tree({ cy: 0.45, rx: 0.38, ry: 0.42, puffs: 24, size: [0.08, 0.13], trunk: 0.03, fork: 0.86, leaf: L([22, 36, 28], [66, 88, 62], [132, 146, 106], z * 0.55), count: 22500, cone: true, hollow: 1 }),
    bush: tree({ cy: 0.6, rx: 0.34, ry: 0.25, puffs: 18, size: [0.09, 0.14], trunk: 0.01, fork: 0.9, leaf: L([18, 36, 16], [74, 108, 38], [168, 184, 80], z), count: 7800, hollow: 1 }),
    bamboo, palmyra, areca, heliconia,
  };
}

const bamboo: Painter = (c, w, h, r) => {
  const lf = ramp(L([30, 48, 20], [104, 130, 52], [188, 198, 104], 1));
  for (let i = 0; i < 34; i++) {
    const s = (i / 33 - 0.5) * 2 + (r() - 0.5) * 0.2, x = w * (0.5 + s * 0.09), top = h * (0.05 + Math.abs(s) * 0.26 + r() * 0.1), ex = w * (0.5 + s * 0.44), k = r();
    limb(c, x, h, ex, top, w * 0.011, w * 0.003, -s * w * 0.12, k > 0.5 ? [136, 146, 72] : [98, 116, 54]);
    for (let j = 0; j < 90; j++) { const t = 0.25 + r() * 0.75, u = 1 - t, mx = (x + ex) / 2 - s * w * 0.12, px = u * u * x + 2 * u * t * mx + t * t * ex, py = u * u * h + 2 * u * t * ((h + top) / 2) + t * t * top, l = w * (0.02 + r() * 0.03), a = 0.6 + r() * 1.9; c.strokeStyle = lf[Math.min(27, (6 + r() * 14 + (1 - py / h) * 8) | 0)]; c.lineWidth = w * 0.0042; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(a) * l * 0.6, py + Math.sin(a) * l * 0.3, px + Math.cos(a) * l, py + Math.sin(a) * l); c.stroke(); }
  }
};
/** The fan palm of the Tamil coast. */
const palmyra: Painter = (c, w, h, r) => {
  const x = w * 0.5, y = h * 0.2; limb(c, x - w * 0.02, h, x, y, w * 0.085, w * 0.06, w * 0.03, [92, 86, 78]);
  for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(30,26,22,.3)'; c.lineWidth = h * 0.0022; const q = y + (h - y) * (i / 40); c.beginPath(); c.moveTo(x - w * 0.045, q); c.lineTo(x + w * 0.045, q + 1); c.stroke(); }
  const fans = Array.from({ length: 40 }, (_, i) => ({ a: (i / 24) * Math.PI * 2 + r() * 0.2, z: i < 24 ? r() : -0.9 - r() * 0.8 })).sort((a, b) => a.z - b.z), lf = ramp(L([26, 40, 26], [82, 106, 56], [164, 174, 100], 1));
  for (const f of fans) { const l = w * 0.2 * (0.75 + f.z * 0.4), fx = x + Math.cos(f.a) * l, fy = y + Math.sin(f.a) * l * 0.9; c.strokeStyle = 'rgb(96,100,60)'; c.lineWidth = w * 0.01; c.beginPath(); c.moveTo(x, y); c.lineTo(fx, fy); c.stroke();
    for (let j = -11; j <= 11; j++) { const a = f.a + j * 0.13, len = w * 0.2 * (1 - Math.abs(j) * 0.025), v = 5 + Math.max(-0.4, f.z) * 9 + (Math.sin(f.a) < 0 ? 6 : 0) + r() * 5; c.strokeStyle = lf[Math.max(0, Math.min(27, v | 0))]; c.lineWidth = w * 0.011; c.beginPath(); c.moveTo(fx, fy); c.quadraticCurveTo(fx + Math.cos(a) * len * 0.6, fy + Math.sin(a) * len * 0.55, fx + Math.cos(a) * len, fy + Math.sin(a) * len + w * 0.02); c.stroke(); } }
  for (let i = 0; i < 9; i++) { c.fillStyle = `rgb(${50 + r() * 26},${34 + r() * 16},${34 + r() * 16})`; c.beginPath(); c.arc(x + (r() - 0.5) * w * 0.14, y + h * 0.02 + r() * h * 0.02, w * 0.022, 0, 7); c.fill(); }
};
/** Slim betel palms, three together. */
const areca: Painter = (c, w, h, r) => {
  const lf = ramp(L([26, 50, 22], [84, 124, 46], [178, 198, 96], 1));
  for (const [bx, top] of [[0.3, 0.24], [0.68, 0.32], [0.5, 0.14]] as const) {
    const x = w * bx, y = h * top; limb(c, x, h, x, y, w * 0.03, w * 0.022, (r() - 0.5) * w * 0.05, [138, 136, 122]); c.fillStyle = 'rgb(112,142,64)'; c.fillRect(x - w * 0.016, y - h * 0.005, w * 0.032, h * 0.06);
    for (let i = 0; i < 11; i++) { const a = -Math.PI * (0.02 + (i / 10) * 0.96), l = w * 0.27; for (let j = 4; j < 34; j++) { const t = j / 34, px = x + Math.cos(a) * l * t, py = y + Math.sin(a) * l * t * 1.25 + t * t * l * 0.55, q = l * 0.24 * Math.sin(Math.PI * t * 0.94); c.strokeStyle = lf[Math.min(27, (7 + r() * 9 + (a < -1.5 ? 0 : 5)) | 0)]; c.lineWidth = w * 0.007; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(px, py); c.lineTo(px + k * q * 0.6, py + q * 0.7); c.stroke(); } } }
  }
};
/** Bright verge plants that love the rain. */
const heliconia: Painter = (c, w, h, r) => {
  for (let i = 0; i < 26; i++) { const x = w * (0.2 + r() * 0.6), a = -Math.PI / 2 + (x / w - 0.5) * 1.9 + (r() - 0.5) * 0.5, l = h * (0.45 + r() * 0.42), ex = x + Math.cos(a) * l * 0.7, ey = h + Math.sin(a) * l, k = 0.45 + r() * 0.65, b = w * 0.045; c.fillStyle = `rgb(${84 * k},${136 * k},${48 * k})`; const nx = -(ey - h) / l, ny = (ex - x) / l; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo((x + ex) / 2 + nx * b, (h + ey) / 2 + ny * b, ex, ey); c.quadraticCurveTo((x + ex) / 2 - nx * b, (h + ey) / 2 - ny * b, x, h); c.fill(); c.strokeStyle = `rgba(200,214,130,${0.3 * k})`; c.lineWidth = w * 0.006; c.beginPath(); c.moveTo(x, h); c.lineTo(ex, ey); c.stroke(); }
  for (let i = 0; i < 7; i++) { const x = w * (0.25 + r() * 0.5), y = h * (0.12 + r() * 0.3); c.strokeStyle = 'rgb(110,130,60)'; c.lineWidth = w * 0.01; c.beginPath(); c.moveTo(x, h * 0.9); c.lineTo(x, y); c.stroke(); for (let j = 0; j < 5; j++) { c.fillStyle = j % 2 ? 'rgb(232,72,36)' : 'rgb(250,168,44)'; c.beginPath(); c.ellipse(x + (j % 2 ? 1 : -1) * w * 0.022, y + j * h * 0.03, w * 0.03, h * 0.014, j % 2 ? -0.5 : 0.5, 0, 7); c.fill(); } }
};
