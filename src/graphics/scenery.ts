import { Line, hash } from '../journey/world';
import type { Sprite } from './atlas';

/** Height of the eye above the fields, focal length, platform drop. */
export const EYE = 3.1, FOCAL = 1.15, PLATFORM_DROP = 1.35, PLATFORM_HALF = 74;

/** Per-instance floats: x,base,z,seed | uv | width,height,sway,glow */
const STRIDE = 12;

interface Lane { z: number; gap: number; jitter: number; pick: (n: number, village: number, i: number) => string | null; sway?: number; scale?: number }

const LANES: Lane[] = [
  { z: 210, gap: 8, jitter: 22, pick: (n) => (n < 0.35 ? 'palm1' : n < 0.7 ? 'tree0' : 'tree1'), scale: 1.25 },
  { z: 140, gap: 11, jitter: 22, pick: (n) => (n < 0.3 ? 'palm0' : n < 0.5 ? 'palm1' : n < 0.78 ? 'tree1' : n < 0.9 ? 'tree0' : null), scale: 1.1 },
  { z: 92, gap: 15, jitter: 20, pick: (n, v) => (n < 0.12 + v * 0.2 ? 'house0' : n < 0.36 ? 'palm2' : n < 0.5 ? 'palm0' : n < 0.66 ? 'tree2' : null) },
  { z: 58, gap: 19, jitter: 14, pick: (n, v) => (n < v * 0.32 ? 'house1' : n < v * 0.38 ? 'temple' : n < 0.5 ? 'palm1' : n < 0.6 ? 'tree1' : n < 0.7 ? 'banana' : null), sway: 0.3 },
  { z: 37, gap: 24, jitter: 8, pick: (n, v) => (n < v * 0.3 ? 'house0' : n < 0.34 ? 'palm0' : n < 0.44 ? 'banana' : n < 0.5 ? 'tree2' : n < 0.56 ? 'walker0' : n < 0.61 ? 'buffalo' : null), sway: 0.35 },
  { z: 21, gap: 13, jitter: 5, pick: (n) => (n < 0.13 ? 'palm2' : n < 0.2 ? 'banana' : n < 0.3 ? 'egret' : n < 0.34 ? 'walker1' : n < 0.42 ? 'bush' : null), sway: 0.3 },
  { z: 9.5, gap: 6.5, jitter: 2.4, pick: (n) => (n < 0.16 ? 'bush' : n < 0.5 ? 'grass' : null), sway: 0.12 },
  { z: 6.1, gap: 1.5, jitter: 0.9, pick: (n) => (n < 0.62 ? 'grass' : null), sway: 0.12 },
];

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function collectScenery(out: Float32Array, line: Line, aspect: number, sprites: Record<string, Sprite>, boards: Record<number, string>, glow: number): number {
  let n = 0;
  const cam = line.x;
  const put = (name: string, x: number, base: number, z: number, seed: number, sway: number, scale = 1) => {
    const s = sprites[name]; const o = n * STRIDE; if (o + STRIDE > out.length) return;
    out.set([x, base, z, seed, s.uv[0], s.uv[1], s.uv[2], s.uv[3], s.w * scale, s.h * scale, sway, 0], o); n++;
  };
  const light = (x: number, y: number, z: number, size: number, k: number) => {
    if (k < 0.02) return; const o = n * STRIDE; if (o + STRIDE > out.length) return;
    out.set([x, y - size / 2, z, hash(x), 0, 0, 0, 0, size, size, 0, k], o); n++;
  };
  const river = line.feature('river', cam - 420, cam + 420);
  const onRiver = (x: number, z: number) => { if (!river) return false; const m = x - z * 0.22; return m > river.from - 5 - z * 0.1 && m < river.to + 5 + z * 0.1; };
  const nearStation = (x: number, z: number) => z < 60 && line.stations.some((s) => Math.abs(x - s.x) < PLATFORM_HALF + z * 0.4);

  LANES.forEach((lane, li) => {
    const half = ((lane.z + lane.jitter) * aspect) / FOCAL + 12;
    const items: [number, number, number, number][] = [];
    for (let i = Math.floor((cam - half) / lane.gap); i <= Math.ceil((cam + half) / lane.gap); i++) {
      const a = hash(i * 1.37 + li * 91.7), b = hash(i * 2.11 + li * 53.3);
      items.push([i, a, b, lane.z + (hash(i * 3.7 + li * 7.9) - 0.5) * lane.jitter]);
    }
    items.sort((p, q) => q[3] - p[3]);
    for (const [i, a, b, z] of items) {
      const x = (i + (b - 0.5) * 0.9) * lane.gap;
      if (onRiver(x, z)) { if (li === 3 && a > 0.86) put('boat', x, -EYE - 0.1, z, a, 0.04); continue; }
      const village = smooth(0.52, 0.66, hash(Math.floor(x / 170)) );
      const name = lane.pick(a, village, i);
      if (!name || (nearStation(x, z) && z < 26)) continue;
      put(name, x, -EYE - 0.12, z, b, name.startsWith('house') || name === 'temple' || name === 'buffalo' || name.startsWith('walker') ? 0 : lane.sway ?? 0.5, (lane.scale ?? 1) * (name === 'grass' ? 0.45 + b * 0.5 : 0.82 + b * 0.4));
      if (name.startsWith('house')) { const s = sprites[name]; const k = (lane.scale ?? 1) * (0.82 + b * 0.4); light(x - s.w * 0.215 * k, -EYE + s.h * 0.28 * k, z - 0.1, 5, glow * 0.75); light(x + s.w * 0.235 * k, -EYE + s.h * 0.28 * k, z - 0.1, 5, glow * 0.6); }
      if (name === 'temple') light(x, -EYE + 1.1, z - 0.1, 4, glow);
    }
  });

  for (const st of line.stations) {
    if (Math.abs(st.x - cam) > 190) continue;
    const base = -PLATFORM_DROP;
    const things: [string, number, number][] = [];
    for (let k = -4; k <= 4; k++) { things.push(['tree1', k * 17 + 5, 13.5 + (k & 1) * 2]); things.push(['lamp', k * 15.5 + 7.2, 8.6]); }
    things.push(['stall', 6.4, 9.1], ['bench', -8.4, 8.4], ['bench', 19, 8.4], ['walker1', 3.7, 7.6], ['walker0', -5.6, 7.9], ['stall', -46, 9.1], ['walker0', 27, 7.7]);
    things.push([boards[st.index] ?? 'board0', -1.1, 6.9], [boards[st.index] ?? 'board0', 56, 7.2], [boards[st.index] ?? 'board0', -58, 7.2]);
    things.sort((a, b) => b[2] - a[2]);
    for (const [name, dx, z] of things) {
      put(name, st.x + dx, name === 'tree1' ? -EYE : base, z, hash(dx), name === 'tree1' ? 0.25 : 0, name.startsWith('walker') ? 0.86 : 1);
      if (name === 'lamp') light(st.x + dx + 0.46, base + 3.94, z - 0.05, 3.2, 0.12 + glow);
      if (name === 'stall') light(st.x + dx, base + 1.7, z - 0.05, 4.6, 0.05 + glow * 0.5);
    }
  }
  // Masts carry the overhead line; none inside the tunnel.
  const half = (4.9 * aspect) / FOCAL + 4;
  for (let i = Math.floor((cam - half) / 54); i <= Math.ceil((cam + half) / 54); i++) {
    const x = i * 54 + 27; const t = line.feature('tunnel', x - 4, x + 4);
    if (!t && !line.stations.some((s) => Math.abs(s.x - x) < 9)) put('mast', x, -EYE - 0.4, 4.9, 0, 0);
  }
  return n;
}
