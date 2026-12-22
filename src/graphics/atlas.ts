/** Everything that stands in the landscape, painted once at start-up. */
export interface Sprite {
  uv: [number, number, number, number];
  /** Size in metres. */
  w: number;
  h: number;
}
type Ctx = CanvasRenderingContext2D;
type Painter = (c: Ctx, w: number, h: number, r: () => number) => void;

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
function crown(c: Ctx, cx: number, cy: number, rx: number, ry: number, r: () => number, col: [number, number, number], dabs: number, size: number) {
  const lobes = Array.from({ length: 13 }, () => {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.72;
    return { x: cx + Math.cos(a) * rx * d, y: cy + Math.sin(a) * ry * d * 0.9, r: 0.26 + r() * 0.24 };
  }).sort((a, b) => b.y - a.y);
  for (const l of lobes) {
    for (let i = 0; i < dabs / 13; i++) {
      const a = r() * Math.PI * 2, d = Math.pow(r(), 0.55);
      const x = l.x + Math.cos(a) * rx * l.r * d, y = l.y + Math.sin(a) * ry * l.r * 1.15 * d;
      const up = -Math.sin(a) * d, gy = (cy - y) / ry;
      const k = 0.55 + up * 0.42 + gy * 0.28 + (r() - 0.5) * 0.24 + (up > 0.55 ? 0.22 : 0);
      c.fillStyle = shade(col[0], col[1], col[2], Math.max(0.22, k));
      c.beginPath(); c.ellipse(x, y, size * (0.6 + r() * 0.8), size * (0.35 + r() * 0.4), r() * 3, 0, 7); c.fill();
    }
  }
}
const broad = (col: [number, number, number], flat: number): Painter => (c, w, h, r) => {
  c.strokeStyle = 'rgb(52,42,32)'; c.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const s = (i / 7 - 0.5);
    c.lineWidth = w * (0.05 - Math.abs(s) * 0.045);
    c.beginPath(); c.moveTo(w * (0.5 + s * 0.09), h); c.quadraticCurveTo(w * (0.5 + s * 0.12), h * 0.72, w * (0.5 + s * 0.8), h * 0.5); c.stroke();
  }
  crown(c, w * 0.5, h * 0.42, w * 0.46, h * flat, r, col, 3800, w * 0.014);
};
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
const bush: Painter = (c, w, h, r) => crown(c, w / 2, h * 0.62, w * 0.46, h * 0.42, r, [92, 128, 44], 1300, w * 0.022);
const grass: Painter = (c, w, h, r) => {
  c.lineCap = 'round';
  for (let i = 0; i < 240; i++) {
    const x = w * (0.14 + r() * 0.72), foot = h * (0.9 + r() * 0.1), l = h * (0.35 + r() * 0.62) * (1 - Math.abs(x / w - 0.5) * 0.9), b = (x / w - 0.5) * w * 0.35 + (r() - 0.5) * w * 0.3;
    c.strokeStyle = shade(112, 146, 50, 0.4 + r() * 0.7); c.lineWidth = w * (0.006 + r() * 0.01);
    c.beginPath(); c.moveTo(x, foot); c.quadraticCurveTo(x + b * 0.15, foot - l * 0.7, x + b, foot - l * (0.75 + r() * 0.15)); c.stroke();
  }
  // Sink the roots into the ground
  c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, h * 0.72, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, h * 0.72, w, h * 0.28);
};
/** A Konkan house: laterite plinth, limewash, Mangalore-tile roof with deep eaves. */
const house = (wall: string, door: string): Painter => (c, w, h, r) => {
  const eave = h * 0.52, x0 = w * 0.12, x1 = w * 0.88;
  c.fillStyle = 'rgb(112,58,40)'; c.fillRect(x0 - w * 0.03, h * 0.9, x1 - x0 + w * 0.06, h * 0.1);
  c.fillStyle = wall; c.fillRect(x0, eave, x1 - x0, h * 0.4);
  for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(60,66,46,${r() * 0.1})`; c.fillRect(x0 + r() * (x1 - x0), eave + r() * h * 0.12, w * 0.006, h * (0.08 + r() * 0.24)); }
  c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(x0, eave, x1 - x0, h * 0.08);
  c.fillStyle = door; c.fillRect(w * 0.45, h * 0.63, w * 0.1, h * 0.27);
  for (const x of [0.23, 0.68]) {
    c.fillStyle = door; c.fillRect(w * x, h * 0.64, w * 0.11, h * 0.14);
    c.fillStyle = 'rgb(255,190,92)'; c.fillRect(w * (x + 0.012), h * 0.655, w * 0.086, h * 0.11);
    c.fillStyle = 'rgba(40,20,10,.8)'; for (let i = 1; i < 4; i++) c.fillRect(w * (x + 0.012 + i * 0.0215), h * 0.655, w * 0.004, h * 0.11);
  }
  for (const x of [0.17, 0.38, 0.62, 0.83]) { c.fillStyle = 'rgb(92,66,46)'; c.fillRect(w * (x - 0.007), eave, w * 0.014, h * 0.4); }
  const ridge = h * 0.12, rows = 15;
  for (let j = 0; j < rows; j++) {
    const t = j / rows, y = ridge + (eave + h * 0.06 - ridge) * t, half = w * (0.26 + 0.23 * t), n = 44;
    for (let i = 0; i < n; i++) {
      const x = w / 2 - half + (i / n) * half * 2, moss = r() < 0.1;
      c.fillStyle = moss ? shade(94, 92, 48, 0.6 + r() * 0.5) : shade(172, 78, 46, (0.5 + r() * 0.36) * (0.75 + t * 0.4));
      c.beginPath(); c.ellipse(x + half / n, y, half / n + 0.5, h * 0.034, 0, 0, Math.PI); c.fill(); c.fillRect(x, y - 1, (half * 2) / n + 0.5, h * 0.018);
    }
  }
  c.fillStyle = 'rgb(112,46,28)'; c.fillRect(w * 0.235, ridge - h * 0.02, w * 0.53, h * 0.028);
};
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
const umbrella = (c: Ctx, x: number, y: number, r: number, col: string) => {
  c.fillStyle = col; c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x - r * 0.8, y - r * 0.95, x, y - r); c.quadraticCurveTo(x + r * 0.8, y - r * 0.95, x + r, y);
  for (let i = 3; i >= 0; i--) c.quadraticCurveTo(x - r + (i + 0.5) * r * 0.5, y - r * 0.16, x - r + i * r * 0.5, y); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = r * 0.03; for (const k of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + k * r * 0.9, y - r * 0.7, x + k * r, y); c.stroke(); }
};
const person = (saree: string, blouse: string, umb: string): Painter => (c, w, h) => {
  c.fillStyle = saree; c.beginPath(); c.moveTo(w * 0.4, h * 0.42); c.quadraticCurveTo(w * 0.3, h * 0.75, w * 0.32, h * 0.97); c.lineTo(w * 0.66, h * 0.97); c.quadraticCurveTo(w * 0.66, h * 0.7, w * 0.6, h * 0.42); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = w * 0.012; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(w * (0.46 + i * 0.02), h * 0.55); c.lineTo(w * (0.38 + i * 0.06), h * 0.96); c.stroke(); }
  c.fillStyle = blouse; c.fillRect(w * 0.39, h * 0.35, w * 0.22, h * 0.13);
  c.fillStyle = saree; c.beginPath(); c.moveTo(w * 0.39, h * 0.35); c.lineTo(w * 0.5, h * 0.35); c.lineTo(w * 0.62, h * 0.52); c.lineTo(w * 0.5, h * 0.55); c.fill();
  c.fillStyle = 'rgb(108,70,48)'; c.beginPath(); c.ellipse(w * 0.5, h * 0.285, w * 0.07, h * 0.052, 0, 0, 7); c.fill();
  c.fillStyle = 'rgb(24,18,16)'; c.beginPath(); c.ellipse(w * 0.49, h * 0.262, w * 0.076, h * 0.042, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgb(108,70,48)'; c.lineWidth = w * 0.045; c.beginPath(); c.moveTo(w * 0.6, h * 0.38); c.lineTo(w * 0.68, h * 0.46); c.lineTo(w * 0.62, h * 0.36); c.stroke();
  c.strokeStyle = 'rgb(40,40,40)'; c.lineWidth = w * 0.014; c.beginPath(); c.moveTo(w * 0.62, h * 0.4); c.lineTo(w * 0.56, h * 0.1); c.stroke();
  umbrella(c, w * 0.54, h * 0.2, w * 0.42, umb);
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
  c.fillStyle = 'rgb(236,188,40)'; c.fillRect(w * 0.13, h * 0.71, w * 0.74, h * 0.18); c.fillStyle = 'rgb(28,24,20)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.15}px Khand`; c.fillText('चहा · CHAI', w / 2, h * 0.808);
  c.fillStyle = 'rgb(152,60,42)'; c.beginPath(); c.moveTo(0, h * 0.22); c.lineTo(w * 0.06, h * 0.08); c.lineTo(w * 0.94, h * 0.08); c.lineTo(w, h * 0.22); c.fill(); c.fillStyle = 'rgba(255,240,220,.75)'; for (let i = 0; i < 9; i += 2) { c.beginPath(); c.moveTo(w * (i / 9), h * 0.22); c.lineTo(w * (0.06 + (i / 9) * 0.88), h * 0.08); c.lineTo(w * (0.06 + ((i + 1) / 9) * 0.88), h * 0.08); c.lineTo(w * ((i + 1) / 9), h * 0.22); c.fill(); }
};

export function paintBoard(c: Ctx, w: number, h: number, devanagari: string, name: string) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = 'rgb(120,124,118)'; c.fillRect(w * 0.1, h * 0.5, w * 0.035, h * 0.5); c.fillRect(w * 0.865, h * 0.5, w * 0.035, h * 0.5);
  const bh = h * 0.66;
  c.fillStyle = 'rgb(28,26,22)'; c.fillRect(0, 0, w, bh);
  const g = c.createLinearGradient(0, 0, w * 0.4, bh); g.addColorStop(0, 'rgb(255,206,28)'); g.addColorStop(1, 'rgb(238,176,16)');
  c.fillStyle = g; c.fillRect(w * 0.012, h * 0.02, w * 0.976, bh - h * 0.04);
  c.fillStyle = 'rgb(22,18,14)'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const fit = (t: string, size: number, y: number) => { c.font = `700 ${size}px Khand`; const m = c.measureText(t).width; if (m > w * 0.88) c.font = `700 ${(size * w * 0.88) / m}px Khand`; c.fillText(t, w / 2, y); };
  fit(devanagari, h * 0.35, h * 0.225);
  fit(name.toUpperCase(), h * 0.27, h * 0.505);
  for (let i = 0; i < 26; i++) { const x = ((i * 73) % 97) / 97; c.fillStyle = `rgba(96,50,20,${0.05 + ((i * 31) % 10) / 90})`; c.fillRect(x * w, h * 0.02, 2, bh * (0.1 + ((i * 17) % 13) / 18)); }
}

const DEFS: [string, number, number, number, Painter][] = [
  // name, texture px wide, metres wide, metres tall, painter
  ['palm0', 400, 9, 13, palm(0.7)], ['palm1', 400, 9, 14.5, palm(-0.9)], ['palm2', 360, 8, 11, palm(0.15)],
  ['tree0', 460, 15, 12, broad([72, 104, 40], 0.36)], ['tree1', 460, 13, 11.5, broad([58, 92, 44], 0.4)], ['tree2', 400, 9, 9, broad([96, 122, 44], 0.4)],
  ['banana', 260, 4.6, 4.6, banana], ['bush', 220, 3.4, 2.2, bush], ['grass', 200, 1.5, 1.05, grass],
  ['house0', 460, 11, 6.6, house('rgb(224,222,204)', 'rgb(40,92,104)')], ['house1', 460, 9.5, 6.2, house('rgb(124,172,170)', 'rgb(96,48,32)')],
  ['house2', 460, 11.5, 6.4, house('rgb(226,178,82)', 'rgb(44,84,60)')], ['house3', 460, 10.5, 6.2, house('rgb(172,82,66)', 'rgb(236,232,216)')], ['church', 330, 9, 10.5, church],
  ['bird0', 80, 1.5, 1.5, flier(1)], ['bird1', 80, 1.5, 1.5, flier(0.25)], ['bird2', 80, 1.5, 1.5, flier(-0.6)],
  ['temple', 230, 5, 9, temple], ['mast', 210, 3, 8.6, mast],
  ['walker0', 150, 1.5, 2.05, person('rgb(178,40,58)', 'rgb(224,172,60)', 'rgb(26,28,32)')], ['walker1', 150, 1.5, 2.05, person('rgb(38,106,116)', 'rgb(214,92,48)', 'rgb(196,58,42)')],
  ['egret', 70, 0.7, 0.95, egret], ['buffalo', 200, 2.9, 1.7, buffalo], ['boat', 260, 7, 2.6, boat],
  ['lamp', 130, 1.5, 4.4, platformLamp], ['bench', 200, 2, 0.85, bench], ['stall', 460, 3.4, 2.9, stall],
];

export interface Atlas { canvas: HTMLCanvasElement; sprites: Record<string, Sprite>; }

export function buildAtlas(): Atlas {
  const S = 2048, canvas = document.createElement('canvas'); canvas.width = canvas.height = S;
  const c = canvas.getContext('2d')!;
  const sprites: Record<string, Sprite> = {};
  // Two station boards are repainted as the journey moves on.
  const defs: typeof DEFS = [...DEFS, ['board0', 620, 4.6, 2.75, () => {}], ['board1', 620, 4.6, 2.75, () => {}]];
  // Shelves, tallest first, at the largest scale that fits the sheet.
  const pack = (k: number) => {
    let x = 4, y = 4, row = 0;
    const items = defs.map((d, i) => { const w = Math.round(d[1] * k); return { d, i, w, h: Math.round((w * d[3]) / d[2]), x: 0, y: 0 }; }).sort((a, b) => b.h - a.h);
    for (const it of items) { if (x + it.w + 8 > S) { x = 4; y += row + 10; row = 0; } it.x = x; it.y = y; x += it.w + 10; row = Math.max(row, it.h); }
    return y + row <= S ? items : null;
  };
  let k = 1, items = pack(k); while (!items) items = pack((k -= 0.02));
  for (const { d, i, w, h, x, y } of items) {
    c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); d[4](c, w, h, rng(i * 977 + 5)); c.restore();
    sprites[d[0]] = { uv: [x / S, y / S, w / S, h / S], w: d[2], h: d[3] };
  }
  return { canvas, sprites };
}
