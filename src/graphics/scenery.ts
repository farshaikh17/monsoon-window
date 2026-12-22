import { Line, hash } from '../journey/world';
import type { Leg } from '../journey/stations';
import type { Sprite } from './atlas';

/** Focal length, platform drop, platform half length. */
export const FOCAL = 1.15, PLATFORM_DROP = 1.35, PLATFORM_HALF = 74;

/** Per-instance floats: x,base,z,seed | uv | width,height,sway,glow. A negative glow is mist. */
const STRIDE = 12;

interface Lane { z: number; gap: number; jitter: number; pick: (n: number, village: number, leg: Leg, i: number) => string | null; sway?: number; scale?: number }
const palm = (i: number) => `palm${((i % 3) + 3) % 3}`;
const home = (leg: Leg, i: number) => (leg.goa ? (i & 1 ? 'house2' : i & 2 ? 'house3' : 'house0') : i & 1 ? 'house1' : 'house0');

const LANES: Lane[] = [
  { z: 210, gap: 8, jitter: 22, pick: (n, _v, L, i) => (n < L.palms * 0.7 ? palm(i) : i & 1 ? 'tree0' : 'tree1'), scale: 1.25 },
  { z: 140, gap: 11, jitter: 22, pick: (n, _v, L, i) => (n < 0.1 + L.palms * 0.62 ? palm(i) : n < 0.86 ? (i & 1 ? 'tree1' : 'tree0') : null), scale: 1.1 },
  { z: 92, gap: 15, jitter: 20, pick: (n, v, L, i) => (n < 0.06 + v * 0.3 ? home(L, i) : n < 0.2 + L.palms * 0.5 ? palm(i) : n < 0.76 && i & 1 ? 'tree2' : null) },
  { z: 58, gap: 19, jitter: 14, pick: (n, v, L, i) => (n < v * 0.36 ? home(L, i) : n < v * 0.42 ? (L.goa ? 'church' : 'temple') : n < 0.2 + L.palms * 0.42 ? palm(i) : n > 0.9 ? 'tree1' : n > 0.78 ? 'banana' : null), sway: 0.3 },
  { z: 37, gap: 24, jitter: 8, pick: (n, v, L, i) => (n < v * 0.34 ? home(L, i) : n < 0.12 + L.palms * 0.3 ? palm(i) : n > 0.9 ? 'banana' : n > 0.84 ? 'tree2' : n > 0.77 ? 'walker0' : n > 0.71 ? 'buffalo' : null), sway: 0.35 },
  { z: 21, gap: 13, jitter: 5, pick: (n, _v, L, i) => (n < 0.04 + L.palms * 0.16 ? palm(i) : n > 0.92 ? 'banana' : n > 0.8 ? 'egret' : n > 0.75 ? 'walker1' : n > 0.66 ? 'bush' : null), sway: 0.3 },
  { z: 9.5, gap: 6.5, jitter: 2.4, pick: (n) => (n < 0.16 ? 'bush' : n < 0.5 ? 'grass' : null), sway: 0.12 },
  { z: 6.1, gap: 1.5, jitter: 0.9, pick: (n) => (n < 0.62 ? 'grass' : null), sway: 0.12 },
];
/** Things that stand firm in the wind. */
const FIRM = /^(house|temple|church|buffalo|walker)/;

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface Air { glow: number; night: number; mist: number; t: number; calm: boolean }

export function collectScenery(out: Float32Array, line: Line, cam: number, eye: number, reach: number, sprites: Record<string, Sprite>, boards: Record<number, string>, air: Air): number {
  let n = 0;
  const raw = (x: number, y: number, z: number, seed: number, w: number, h: number, sway: number, glow: number, uv = [0, 0, 0, 0]) => {
    const o = n * STRIDE; if (o + STRIDE > out.length) return;
    out.set([x, y, z, seed, uv[0], uv[1], uv[2], uv[3], w, h, sway, glow], o); n++;
  };
  const put = (name: string, x: number, base: number, z: number, seed: number, sway: number, scale = 1) => { const s = sprites[name]; raw(x, base, z, seed, s.w * scale, s.h * scale, sway, 0, s.uv); };
  const light = (x: number, y: number, z: number, size: number, k: number) => { if (k >= 0.02) raw(x, y - size / 2, z, hash(x), size, size, 0, k); };
  const leg = line.leg;
  const river = line.feature('river', cam - 460, cam + 460);
  const onRiver = (x: number, z: number) => { if (!river) return false; const m = x - z * 0.22; return m > river.from - 5 - z * 0.1 && m < river.to + 5 + z * 0.1; };
  const nearStation = (x: number, z: number) => z < 60 && line.stations.some((s) => Math.abs(x - s.x) < PLATFORM_HALF + z * 0.4);

  LANES.forEach((lane, li) => {
    if (eye > 9 && lane.z < 7) return; // far below the viaduct, out of sight
    const half = (lane.z + lane.jitter) * reach + 12;
    const items: [number, number, number, number][] = [];
    for (let i = Math.floor((cam - half) / lane.gap); i <= Math.ceil((cam + half) / lane.gap); i++) {
      items.push([i, hash(i * 1.37 + li * 91.7), hash(i * 2.11 + li * 53.3), lane.z + (hash(i * 3.7 + li * 7.9) - 0.5) * lane.jitter]);
    }
    items.sort((p, q) => q[3] - p[3]);
    for (const [i, a, b, z] of items) {
      const x = (i + (b - 0.5) * 0.9) * lane.gap;
      if (onRiver(x, z)) { if (li === 3 && a > 0.86) put('boat', x, -eye - 0.1, z, a, 0.04); continue; }
      const village = smooth(0.42, 0.62, hash(Math.floor(x / 170))) * leg.villages * 1.4;
      const name = lane.pick(a, village, leg, i);
      if (!name || (nearStation(x, z) && z < 26)) continue;
      const k = (lane.scale ?? 1) * (name === 'grass' ? 0.45 + b * 0.5 : 0.82 + b * 0.4), s = sprites[name];
      put(name, x, -eye - 0.12, z, b, FIRM.test(name) ? 0 : lane.sway ?? 0.5, k);
      if (name.startsWith('house')) { light(x - s.w * 0.215 * k, -eye + s.h * 0.28 * k, z - 0.1, 5, air.glow * 0.75); light(x + s.w * 0.235 * k, -eye + s.h * 0.28 * k, z - 0.1, 5, air.glow * 0.6); }
      if (name === 'temple' || name === 'church') light(x, -eye + 1.1, z - 0.1, 4, air.glow);
    }
    // Mist lies in front of the wood behind it, drifting slowly.
    if (li < 5 && air.mist > 0.02) {
      const gap = lane.z * 0.62, drift = air.t * (0.35 + li * 0.08), reachM = half + gap;
      for (let i = Math.floor((cam - drift - reachM) / gap); i <= Math.ceil((cam - drift + reachM) / gap); i++) {
        const a = hash(i * 5.1 + li * 17.3); if (a > 0.78) continue;
        raw(i * gap + drift + a * gap * 0.5, -eye - lane.z * 0.015, lane.z - lane.jitter * 0.55, a, gap * (1.5 + a), lane.z * (0.07 + a * 0.09), 0, -air.mist * (0.55 + a * 0.6));
      }
    }
    // Egrets going home, over the far fields.
    if (li === 3 && air.night < 0.8 && !air.calm) {
      const span = 760, k = Math.floor((cam + air.t * 5) / span);
      for (let f = k - 1; f <= k + 1; f++) for (let j = 0; j < 9; j++) {
        const h = hash(f * 7.7 + j), x = f * span - air.t * 5 + 380 + j * 3.4 + h * 2, y = 9 + hash(f) * 7 + Math.abs(j - 3) * 0.9 + Math.sin(air.t * 0.8 + j) * 0.4;
        const phase = (air.t * 2.4 + h * 3) % 1; put(phase < 0.35 ? 'bird0' : phase < 0.55 ? 'bird1' : phase < 0.85 ? 'bird2' : 'bird1', x, y, 55, 0, 0, 1);
        const o = (n - 1) * STRIDE; out[o + 4] += out[o + 6]; out[o + 6] *= -1; // they fly towards the sea, to the left
      }
    }
    // Fireflies in the verge after dark.
    if (li === 6 && air.night > 0.7 && line.v < 16) {
      for (let i = Math.floor((cam - 16) / 1.7); i <= Math.ceil((cam + 16) / 1.7); i++) {
        const a = hash(i * 9.1), z = 7.5 + a * 9, blink = Math.max(0, Math.sin(air.t * (0.9 + a) + i * 2.4)); if (onRiver(i * 1.7, z) || nearStation(i * 1.7, z)) continue;
        light(i * 1.7 + Math.sin(air.t * 0.5 + i) * 0.7, -Math.min(eye, 5) + 0.5 + a * 1.5 + Math.sin(air.t * 0.7 + i * 1.3) * 0.3, z, 0.42, blink * blink * 0.9 * air.night);
      }
    }
  });

  for (const st of line.stations) {
    if (Math.abs(st.x - cam) > 190) continue;
    const base = -PLATFORM_DROP, board = boards[st.index] ?? 'board0';
    const pace = (seed: number, range: number) => { const u = (air.t * 0.55 + seed) % (range * 2); return u < range ? u : range * 2 - u; };
    const things: [string, number, number][] = [];
    for (let k = -4; k <= 4; k++) { things.push(['tree1', k * 17 + 5, 13.5 + (k & 1) * 2]); things.push(['lamp', k * 15.5 + 7.2, 8.6]); }
    things.push(['stall', 6.4, 9.1], ['bench', -8.4, 8.4], ['bench', 19, 8.4], ['walker1', 3.9, 7.9], ['walker0', air.calm ? -5.6 : -16 + pace(9, 13), 6.2], ['stall', -46, 9.1], ['walker0', 27, 7.7], ['walker1', air.calm ? 14 : 24 - pace(3, 11), 7.4]);
    things.push([board, -1.1, 6.9], [board, 56, 7.2], [board, -58, 7.2]);
    things.sort((a, b) => b[2] - a[2]);
    for (const [name, dx, z] of things) {
      put(name, st.x + dx, name === 'tree1' ? -eye : base, z, hash(dx), name === 'tree1' ? 0.25 : 0, name.startsWith('walker') ? 0.86 : 1);
      if (name === 'lamp') light(st.x + dx + 0.46, base + 3.94, z - 0.05, 3.2, 0.12 + air.glow);
      if (name === 'stall') light(st.x + dx, base + 1.7, z - 0.05, 4.6, 0.05 + air.glow * 0.5);
    }
  }
  // Masts carry the overhead line; none inside a tunnel.
  const half = 4.9 * reach + 4;
  for (let i = Math.floor((cam - half) / 54); i <= Math.ceil((cam + half) / 54); i++) {
    const x = i * 54 + 27; const t = line.feature('tunnel', x - 4, x + 4);
    if (!t && !line.stations.some((s) => Math.abs(s.x - x) < 9)) put('mast', x, -3.5, 4.9, 0, 0);
  }
  return n;
}
