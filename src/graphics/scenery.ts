import { Line, Meet, hash } from '../journey/world';
import type { Land, Leg } from '../journey/stations';
import type { Sprite } from './atlas';

/** Focal length, platform drop, platform half length. */
export const FOCAL = 1.15, PLATFORM_DROP = 1.35, PLATFORM_HALF = 74;

/** Per-instance floats: x,base,z,seed | uv | width,height,sway,glow. Glow below 0 is mist, below -10 a shadow. */
const STRIDE = 12;

type Pick = (n: number, village: number, leg: Leg, i: number) => string | null;
interface Lane { z: number; gap: number; jitter: number; sway?: number; scale?: number; pick: Pick }
const of = (list: string[], i: number) => list[((i % list.length) + list.length) % list.length];

/** What grows and what is built in each kind of country. */
const LAND: Record<Land, { wood: string[]; palm: string[]; tree: string[]; home: string[]; shrine: string; verge: string[] }> = {
  konkan: { wood: ['mango', 'rain', 'neem'], palm: ['palm0', 'palm1', 'palm2'], tree: ['mango', 'young', 'rain', 'gulmohar', 'neem'], home: ['house0', 'house1', 'house3'], shrine: 'temple', verge: ['banana', 'bamboo', 'heliconia', 'bush'] },
  goa: { wood: ['mango', 'rain', 'palm1'], palm: ['palm0', 'palm1', 'palm2'], tree: ['gulmohar', 'mango', 'young'], home: ['house2', 'house3', 'house1', 'house0'], shrine: 'church', verge: ['banana', 'heliconia', 'bush'] },
  jungle: { wood: ['rain', 'mango', 'young', 'bamboo'], palm: ['areca'], tree: ['mango', 'rain', 'bamboo', 'young'], home: ['house1', 'house0'], shrine: 'temple', verge: ['bamboo', 'banana', 'heliconia', 'bush'] },
  tea: { wood: ['oak', 'euca', 'oak'], palm: ['euca'], tree: ['oak', 'euca', 'oak', 'young'], home: ['house1', 'house0', 'house3'], shrine: 'church', verge: ['heliconia', 'bush'] },
  plain: { wood: ['neem', 'palmyra', 'young'], palm: ['palmyra'], tree: ['neem', 'rain', 'palmyra'], home: ['house2', 'house0', 'house3'], shrine: 'gopuram', verge: ['bush', 'banana'] },
  coast: { wood: ['casuarina', 'palmyra', 'palm2'], palm: ['palm0', 'palmyra', 'palm2'], tree: ['casuarina', 'neem'], home: ['house2', 'house1'], shrine: 'gopuram', verge: ['bush'] },
  desert: { wood: ['khejri'], palm: ['khejri'], tree: ['khejri', 'neem', 'khejri'], home: ['hut', 'haveli0', 'hut', 'hut', 'haveli1'], shrine: 'chhatri', verge: ['bush'] },
  north: { wood: ['neem', 'mango', 'young', 'neem'], palm: ['palm2'], tree: ['neem', 'mango', 'young', 'palm2'], home: ['flat0', 'flat1', 'flat2', 'flat3'], shrine: 'shikhara', verge: ['bush', 'banana', 'bush'] },
  city: { wood: ['block0', 'block1', 'block2', 'mango'], palm: ['palm2'], tree: ['mango', 'neem', 'young'], home: ['flat0', 'block1', 'flat2', 'flat1'], shrine: 'shikhara', verge: ['banana', 'bush'] },
  hima: { wood: ['deodar', 'oak', 'deodar'], palm: ['deodar'], tree: ['deodar', 'oak', 'deodar', 'young'], home: ['tin0', 'tin1', 'tin2'], shrine: 'gompa', verge: ['bush', 'bamboo'] },
  vale: { wood: ['deodar', 'poplar', 'deodar', 'willow'], palm: ['poplar'], tree: ['chinar', 'apple', 'willow', 'apple'], home: ['chalet0', 'chalet1', 'chalet2'], shrine: 'khanqah', verge: ['bush', 'apple'] },
};
/** The desert is mostly empty, and what is there stands well apart. */
const DRY: Pick[] = [
  (n, _v, L, i) => (n < 0.16 ? wood(L, i) : null), (n, v, L, i) => (n < 0.1 ? wood(L, i) : n < 0.1 + v * 0.13 ? home(L, i) : null),
  (n, v, L, i) => (n < v * 0.22 ? home(L, i) : n > 0.86 ? tree(L, i) : n > 0.74 ? 'bush' : null), (n, v, L, i) => (n < v * 0.24 ? home(L, i) : n < v * 0.28 ? 'chhatri' : n > 0.9 ? tree(L, i) : n > 0.7 ? 'bush' : null),
  (n, v, L, i) => (n < v * 0.16 ? home(L, i) : n > 0.93 ? tree(L, i) : n > 0.83 ? 'camel' : n > 0.62 ? 'bush' : null), (n, _v, L, i) => (n > 0.97 ? tree(L, i) : n > 0.91 ? 'buffalo' : n > 0.8 ? 'bush' : n < 0.3 ? 'grass' : null),
  (n) => (n < 0.12 ? 'bush' : n < 0.36 ? 'grass' : null), (n) => (n < 0.03 ? 'bush' : n < 0.26 ? 'grass' : null), (n) => (n < 0.2 ? 'grass' : null),
];
/** In the city there is always a building behind the building. */
const TOWN: Pick[] = [
  (n, _v, L, i) => (n < 0.8 ? wood(L, i) : null), (n, _v, L, i) => (n < 0.62 ? of(['block1', 'block0', 'block2'], i) : n < 0.8 ? tree(L, i) : null), (n, v, L, i) => (n < 0.3 + v * 0.3 ? home(L, i) : n > 0.72 ? tree(L, i) : null),
  (n, v, L, i) => (n < 0.18 + v * 0.34 ? of(['flat0', 'flat2', 'flat1'], i) : n < 0.24 + v * 0.36 ? 'shikhara' : n > 0.74 ? tree(L, i) : n > 0.6 ? verge(L, i) : null), (n, v, L, i) => (n < 0.1 + v * 0.26 ? of(['flat1', 'flat0', 'flat2'], i) : n < 0.2 + v * 0.3 ? 'washing' : n > 0.86 ? tree(L, i) : n > 0.7 ? verge(L, i) : null),
  (n, _v, L, i) => (n > 0.94 ? tree(L, i) : n > 0.82 ? verge(L, i) : n < 0.04 ? 'cow' : null), (n) => (n < 0.12 ? 'bush' : n < 0.32 ? 'grass' : null), (n) => (n < 0.05 ? 'bush' : n < 0.4 ? 'grass' : null), (n) => (n < 0.45 ? 'grass' : null),
];
/** Famous things that can be seen from the platform: what, how far along, how far out, and its size. */
const SIGHTS: Record<number, [string, number, number, number]> = { 27: ['fort', 34, 230, 1.15], 33: ['fort', 34, 230, 0.7], 35: ['fort', 34, 230, 1], 45: ['tomb', 30, 170, 1.1], 62: ['tomb', 30, 170, 1.1], 54: ['bridge', 18, 190, 1.15], 71: ['terminus', 26, 118, 0.9] };
const palm = (L: Leg, i: number) => of(LAND[L.land].palm, i), wood = (L: Leg, i: number) => of(LAND[L.land].wood, i), tree = (L: Leg, i: number) => of(LAND[L.land].tree, i), home = (L: Leg, i: number) => of(LAND[L.land].home, i), verge = (L: Leg, i: number) => of(LAND[L.land].verge, i);
const farm = (L: Leg) => L.land !== 'jungle' && L.land !== 'coast' && L.land !== 'desert' && L.land !== 'city';

const LANES: Lane[] = [
  { z: 215, gap: 8, jitter: 26, scale: 1.25, pick: (n, _v, L, i) => (n < L.palms * 0.5 ? palm(L, i) : n < (L.land === 'tea' ? 0.35 : 0.95) ? wood(L, i) : null) },
  { z: 140, gap: 11, jitter: 26, scale: 1.1, pick: (n, v, L, i) => (n < 0.05 + L.palms * 0.4 ? palm(L, i) : n < 0.1 + L.palms * 0.4 + v * 0.2 ? home(L, i) : n < (L.land === 'tea' ? 0.34 : 0.84) ? wood(L, i) : null) },
  { z: 92, gap: 15, jitter: 20, pick: (n, v, L, i) => (n < 0.05 + v * 0.34 ? home(L, i) : n < 0.17 + L.palms * 0.45 ? palm(L, i) : n < (L.land === 'jungle' ? 0.95 : 0.66) ? tree(L, i) : null) },
  { z: 58, gap: 19, jitter: 14, sway: 0.3, pick: (n, v, L, i) => (n < v * 0.36 ? home(L, i) : n < v * 0.4 ? LAND[L.land].shrine : n < 0.2 + L.palms * 0.36 ? palm(L, i) : n > (L.land === 'jungle' ? 0.45 : 0.82) ? tree(L, i) : n > 0.7 ? verge(L, i) : null) },
  { z: 37, gap: 21, jitter: 9, sway: 0.35, pick: (n, v, L, i) => (n < v * 0.3 ? home(L, i) : n < v * (L.land === 'hima' ? 0.5 : 0.36) ? 'washing' : n < 0.12 + L.palms * 0.28 ? palm(L, i) : n > 0.9 ? tree(L, i) : n > 0.83 && farm(L) ? (L.land === 'tea' ? 'lady2' : 'planters') : n > 0.77 && farm(L) ? (i & 1 ? 'cow' : 'buffalo') : n > (L.land === 'jungle' ? 0.45 : 0.7) ? verge(L, i) : null) },
  { z: 22.5, gap: 12, jitter: 3, sway: 0.3, pick: (n, _v, L, i) => (n < 0.03 + L.palms * 0.13 ? palm(L, i) : n > 0.94 ? tree(L, i) : n > (L.land === 'jungle' ? 0.6 : 0.88) ? verge(L, i) : n > 0.79 && farm(L) ? (L.land === 'tea' ? of(['lady0', 'lady1', 'gent1'], i) : 'egret') : n > 0.75 && farm(L) ? 'planters' : null) },
  { z: 12, gap: 5.6, jitter: 3, sway: 0.14, pick: (n, _v, L, i) => (n < (L.land === 'jungle' ? 0.5 : 0.13) ? (n < 0.045 ? verge(L, i) : 'bush') : n < 0.42 && L.land !== 'tea' ? 'grass' : null) },
  { z: 8.6, gap: 3.1, jitter: 1.8, sway: 0.12, pick: (n, _v, L) => (n < 0.05 ? 'bush' : n < 0.62 - (L.land === 'coast' ? 0.3 : 0) ? 'grass' : null) },
  { z: 6.2, gap: 1.25, jitter: 0.9, sway: 0.12, pick: (n, _v, L) => (n < 0.7 - (L.land === 'coast' ? 0.45 : 0) ? 'grass' : null) },
];
/** Things that stand firm in the wind, and those with a wide foot. */
const FIRM = /^(house|flat|block|tin|gompa|shikhara|tomb|bridge|ghats|terminus|hut|haveli|chalet|chhatri|khanqah|fort|camel|temple|church|gopuram|buffalo|cow|lady|gent|planters|egret|pole)/, SMALL = /^(egret|planters|camel|lady|gent|grass|heliconia|washing)/;

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Living things, and all that rolls, shake the snow off. */
const BARE = /^(lady|gent|child|seller|porter|camel|cow|buffalo|dog|bird|bus|scooter|rickshaw|board|coach|loco)/;

/** `halt` is seconds since the train came to rest at a platform. */
export interface Air { snow: boolean; sun: number; glow: number; night: number; mist: number; t: number; calm: boolean; halt: number; meet: Meet }

export function collectScenery(out: Float32Array, line: Line, cam: number, eye: number, reach: number, sprites: Record<string, Sprite>, boards: Record<number, string>, air: Air): number {
  let n = 0;
  const raw = (x: number, y: number, z: number, seed: number, w: number, h: number, sway: number, glow: number, uv = [0, 0, 0, 0]) => {
    const o = n * STRIDE; if (o + STRIDE > out.length) return;
    out[o] = x; out[o + 1] = y; out[o + 2] = z; out[o + 3] = seed; out[o + 4] = uv[0]; out[o + 5] = uv[1]; out[o + 6] = uv[2]; out[o + 7] = uv[3]; out[o + 8] = w; out[o + 9] = h; out[o + 10] = sway; out[o + 11] = glow; n++;
  };
  /** A negative scale turns the drawing to face the other way. */
  const put = (name: string, x: number, base: number, z: number, seed: number, sway: number, scale = 1) => { const s = sprites[name]; if (!s) return; const k = Math.abs(scale); raw(x, base, z, seed, s.w * k, s.h * k, BARE.test(name) ? -1 : sway, 0, scale < 0 ? [s.uv[0] + s.uv[2], s.uv[1], -s.uv[2], s.uv[3]] : s.uv); };
  const shadow = (x: number, base: number, z: number, wide: number, k: number, above = eye) => { const h = Math.max(0.05, (wide * 0.42 * above) / z); raw(x - wide * 0.05, base - h * 0.42, z + 0.02, 0, wide, h, 0, -10 - k * (1 - air.night * 0.4) * (1 + air.sun * 0.5)); };
  const light = (x: number, y: number, z: number, size: number, k: number) => { if (k >= 0.02) raw(x, y - size / 2, z, hash(x), size, size, 0, k); };
  const leg = line.leg, coast = leg.land === 'coast';
  const river = line.feature('river', cam - 460, cam + 460), strait = !!river && coast && river.to - river.from > 1000;
  const onRiver = (x: number, z: number) => { if (!river) return false; const zz = strait ? Math.min(z, 40) : z, m = x - zz * 0.22; return m > river.from - 5 - zz * 0.1 && m < river.to + 5 + zz * 0.1; };
  const nearStation = (x: number, z: number) => z < 60 && line.stations.some((s) => Math.abs(x - s.x) < PLATFORM_HALF + z * 0.4);
  const road = line.road(cam), onRoad = (x: number, pad = 0) => !!road && x > road.from - pad && x < road.to + pad;
  const gates = line.crossings(cam - 90, cam + 90), nearGate = (x: number, z: number) => z < 24 && gates.some((g) => Math.abs(x - g) < 7);
  const foot = -eye - 0.12;

  const sight = (name: string, x: number, z: number, k: number) => { const s = sprites[name]; if (!s || Math.abs(x - cam) > z * reach + s.w * 0.6) return; put(name, x, foot - 0.6, z, 0, 0, k); light(x, foot + s.h * 0.4, z - 1, s.h * 1.1, air.glow * 0.35); if (name === 'ghats') for (let i = 0; i < 26; i++) light(x + (hash(i) - 0.5) * 112, foot + 0.6 + hash(i * 3) * 3, z - 2, 3.4, air.glow * (0.4 + 0.4 * hash(i * 7 + Math.floor(air.t * 3)))); };
  const famous: [string, number, number, number][] = line.stations.filter((s) => SIGHTS[s.index]).map((s) => { const [name, dx, z, k] = SIGHTS[s.index]; return [name, s.x + dx, z, k]; });
  if (leg.sight) { const g = leg.sight, k0 = Math.floor((cam - line.origin) / leg.cycle); for (const k of [k0 - 1, k0, k0 + 1]) if (k >= 0 && line.feature('river', line.origin + k * leg.cycle + (leg.river?.from ?? 0) + 1, line.origin + k * leg.cycle + (leg.river?.to ?? 1))) famous.push([g.name, line.origin + k * leg.cycle + g.at, g.z, 1]); }
  LANES.forEach((lane, li) => {
    // each famous thing stands among the trees at its own distance
    for (const [name, x, z, k] of famous) if (z > lane.z && (li === 0 || z <= LANES[li - 1].z)) sight(name, x, z, k);
    const hides = (x: number, z: number) => famous.some(([name, fx, fz, k]) => z < fz && z > 26 && Math.abs(x - (cam + ((fx - cam) * z) / fz)) < ((sprites[name]?.w ?? 0) * k * 0.5 * z) / fz + 3);
    if (eye > 9 && lane.z < 9) return; // far below the viaduct, out of sight
    if (coast && lane.z > 38) return; // out there is the sea
    const half = (lane.z + lane.jitter) * reach + 14;
    const items: [number, number, number, number][] = [];
    for (let i = Math.floor((cam - half) / lane.gap); i <= Math.ceil((cam + half) / lane.gap); i++) {
      items.push([i, hash(i * 1.37 + li * 91.7), hash(i * 2.11 + li * 53.3), lane.z + (hash(i * 3.7 + li * 7.9) - 0.5) * lane.jitter]);
    }
    items.sort((p, q) => q[3] - p[3]);
    for (const [i, a, b, z] of items) {
      const x = (i + (b - 0.5) * 0.9) * lane.gap;
      if (onRiver(x, z)) { if ((li === 3 || (li === 4 && leg.land === 'vale')) && a > (leg.land === 'vale' ? 0.66 : 0.8) && leg.land !== 'tea' && leg.land !== 'desert') { put(a > 0.9 ? 'vallam' : 'boat', x, foot + Math.sin(air.t + i) * 0.08, z, a, 0.03, i & 1 ? 1 : -1); } continue; }
      const village = smooth(0.42, 0.62, hash(Math.floor(x / 170))) * leg.villages * 1.4;
      const name = (leg.land === 'desert' ? DRY[li] : leg.land === 'city' ? TOWN[li] : lane.pick)(a, village, leg, i);
      if (!name || !sprites[name] || (famous.length > 0 && hides(x, z) && !/^(bush|grass|cow|buffalo|planters|egret|lady|gent|heliconia)/.test(name)) || (air.snow && (/^(planters|washing|cow|heliconia)/.test(name) || (name === 'grass' && a > 0.2))) || (nearStation(x, z) && z < 28) || nearGate(x, z) || (onRoad(x, 14) && z > 13.8 && z < 21.6)) continue;
      const k = (lane.scale ?? 1) * (name === 'grass' ? 0.45 + b * 0.55 : /^(lady|gent|cow|buffalo|planters)/.test(name) ? 0.92 + b * 0.1 : 0.82 + b * 0.4), s = sprites[name], turn = i & 1 && name !== 'washing' ? -1 : 1;
      if (z < 110 && name !== 'grass') shadow(x, foot, z, s.w * k * (SMALL.test(name) ? 0.9 : FIRM.test(name) ? 1.12 : 0.95), SMALL.test(name) ? 0.3 : 0.5);
      put(name, x, foot, z, b, FIRM.test(name) ? 0 : lane.sway ?? 0.5, k * turn);
      if (/^(flat|tin)/.test(name) && z < 110) light(x + s.w * 0.12 * k * turn, foot + s.h * 0.3 * k, z - 0.1, 6, air.glow * 0.6);
      if (name.startsWith('house') && z < 150) for (const [wx, g] of [[-0.042, 0.55], [0.13, 0.4], [0.308, 0.55]]) light(x + s.w * wx * k * turn, foot + s.h * 0.29 * k, z - 0.1, 5.5, air.glow * g);
      if (name === 'temple' || name === 'church' || name === 'gopuram' || name === 'shikhara' || name === 'gompa') light(x, foot + 1.3, z - 0.1, 5, air.glow);
    }
    // Mist lies in front of the wood behind it, drifting slowly.
    const mist = air.mist * (leg.land === 'tea' || leg.land === 'hima' ? 1.5 : leg.land === 'jungle' ? 1.25 : leg.land === 'city' ? 0.6 : 1);
    if (li < 5 && mist > 0.02 && leg.land !== 'desert') {
      const gap = lane.z * 0.62, drift = air.t * (0.35 + li * 0.08), reachM = half + gap;
      for (let i = Math.floor((cam - drift - reachM) / gap); i <= Math.ceil((cam - drift + reachM) / gap); i++) {
        const a = hash(i * 5.1 + li * 17.3); if (a > 0.78) continue;
        raw(i * gap + drift + a * gap * 0.5, -eye - lane.z * 0.015, lane.z - lane.jitter * 0.55, a, gap * (1.5 + a), lane.z * (0.07 + a * 0.09), 0, -Math.min(1.2, mist * (0.45 + a * 0.6)));
      }
    }
    // Egrets, or terns by the sea, going home over the far fields.
    if (li === 3 && air.night < 0.8 && !air.calm) {
      const span = 760, k = Math.floor((cam + air.t * 5) / span);
      for (let f = k - 1; f <= k + 1; f++) for (let j = 0; j < 9; j++) {
        const h = hash(f * 7.7 + j), x = f * span - air.t * 5 + 380 + j * 3.4 + h * 2, y = 9 + hash(f) * 7 + Math.abs(j - 3) * 0.9 + Math.sin(air.t * 0.8 + j) * 0.4;
        const phase = (air.t * 2.4 + h * 3) % 1; put(phase < 0.35 ? 'bird0' : phase < 0.55 ? 'bird1' : phase < 0.85 ? 'bird2' : 'bird1', x, y, 55, 0, 0, -1);
      }
    }
    // Traffic keeps to the wet road beside the line.
    if (li === 5 && road && onRoad(cam, 60)) {
      const span = road.to - road.from;
      for (let j = 0; j < 14; j++) {
        const right = j % 2 === 0, name = of(['bus', 'scooter', 'rickshaw', 'scooter', 'rickshaw', 'scooter', 'bus'], j), pace = name === 'bus' ? 9.5 : name === 'scooter' ? 8 + hash(j) * 3 : 6.5;
        const u = ((hash(j * 3.3 + road.from) * span + (right ? 1 : -1) * pace * (air.calm ? 0 : air.t)) % span + span) % span, x = road.from + u, z = right ? 16.1 : 19.2, s = sprites[name], fade = Math.min(1, u / 20, (span - u) / 20);
        if (fade < 1 && !air.calm && fade < 0.15) continue;
        shadow(x, foot, z, s.w * 1.05, 0.6); put(name, x, foot, z, 0, 0, right ? 1 : -1);
        light(x + (right ? 1 : -1) * s.w * 0.48, foot + (name === 'bus' ? 0.75 : 0.7), z - 0.05, 3.4, 0.12 + air.glow * 0.8);
      }
    }
    // A level crossing: the gate is down, and everyone waits for you to go by.
    if (li === 6) for (const g of gates) {
      const wave = (j: number) => (air.calm || (air.t * 2.6 + j * 0.37) % 1 < 0.5 ? 'child0' : 'child1');
      const cast: [string, number, number, number][] = [['rickshaw', 1.7, 12.6, 1], ['scooter', -1.5, 11.7, -1], ['cow', 6.4, 12, -1], ['gent1', 3.7, 10.9, 1], ['lady1', -3.4, 10.8, -1], [wave(0), 0.3, 10.2, 1], [wave(1), -0.6, 10.1, -1], [wave(2), 1.3, 10.15, 1], ['gate', 0.2, 9.7, 1]];
      if (hash(g) > 0.5) cast.unshift(['bus', -5.2, 14.2, 1]);
      cast.sort((p, q) => q[2] - p[2]);
      for (const [name, dx, z, dir] of cast) { if (!sprites[name]) continue; shadow(g + dx, foot, z, sprites[name].w * 0.95, 0.45); put(name, g + dx, foot + (name.startsWith('child') && !air.calm ? Math.max(0, Math.sin(air.t * 7 + dx * 9)) * 0.09 : 0), z, 0, 0, dir * (leg.land === 'jungle' ? 0.9 : 1)); }
      light(g + 3.1, foot + 1, 12.5, 3, air.glow * 0.7); light(g + 0.2, foot + 0.95, 9.65, 1.6, 0.25 + air.glow * 0.5);
    }
    // Fireflies in the verge after dark.
    if (li === 7 && air.night > 0.7 && line.v < 16 && !coast && !air.snow && leg.land !== 'desert') {
      for (let i = Math.floor((cam - 16) / 1.7); i <= Math.ceil((cam + 16) / 1.7); i++) {
        const a = hash(i * 9.1), z = 7.5 + a * 9, blink = Math.max(0, Math.sin(air.t * (0.9 + a) + i * 2.4)); if (onRiver(i * 1.7, z) || nearStation(i * 1.7, z)) continue;
        light(i * 1.7 + Math.sin(air.t * 0.5 + i) * 0.7, -Math.min(eye, 5) + 0.5 + a * 1.5 + Math.sin(air.t * 0.7 + i * 1.3) * 0.3, z, 0.42, blink * blink * 0.9 * air.night);
      }
    }
  });

  // The old bridge, still standing beside the new one, and boats in the strait.
  if (strait && river) {
    const L = sprites.span.w; for (let i = Math.floor((cam - 90) / L); i <= Math.ceil((cam + 90) / L); i++) { const x = i * L; if (x > river.from + 30 && x < river.to - 30) put('span', x, foot - 0.4, 34, 0, 0); }
    for (let i = Math.floor((cam - 40) / 47); i <= Math.ceil((cam + 40) / 47); i++) { const x = i * 47 + hash(i) * 20, z = 21 + hash(i * 3) * 6; if (x > river.from + 40 && x < river.to - 40 && hash(i * 7) < 0.6) { put(i & 1 ? 'vallam' : 'boat', x, foot - 0.2 + Math.sin(air.t * 1.1 + i) * 0.12, z, 0, 0.05, i & 2 ? 1 : -1); light(x, foot + 2.2, z - 0.1, 2.4, air.glow * 0.7); } }
  }
  if (hasWires(leg)) {
    for (let i = Math.floor((cam - 11 * reach - 9) / 44); i <= Math.ceil((cam + 11 * reach) / 44); i++) { const x = i * 44 + 9; if (eye < 9 && !line.feature('tunnel', x - 5, x + 5) && !onRiver(x, 11)) put('pole', x, foot, 11, 0, 0); }
  }
  // Another train, on the next track.
  if (air.meet.x !== null) {
    let x = air.meet.x + 8.2; const cars = ['loco', ...Array<string>(9).fill('coach')];
    for (const c of cars) { const w = sprites[c].w; if (Math.abs(x - cam) < 30) put(c, x, -2.35, 6, 0, 0); x += (c === 'loco' ? 8.2 : w / 2) + 10.9 - (c === 'loco' ? 0 : 0.1); }
    if (Math.abs(air.meet.x - cam) < 30) light(air.meet.x + 0.4, -0.55, 5.9, 5, 0.5 + air.glow);
  }

  for (const st of line.stations) {
    if (Math.abs(st.x - cam) > 190) continue;
    const base = -PLATFORM_DROP, board = boards[st.index] ?? 'board0', small = leg.land === 'tea' || leg.land === 'jungle' || leg.land === 'hima';
    const pace = (seed: number, range: number) => { const u = (air.t * 0.55 + seed) % (range * 2); return u < range ? [u, 1] : [range * 2 - u, -1]; };
    // name, along the platform, out from the window, facing and size
    const things: [string, number, number, number][] = [];
    const kinds = LAND[leg.land].tree;
    for (let k = -4; k <= 4; k++) { things.push([of(kinds, k * k + k), k * 17 + 5, 14 + (k & 1) * 2.4, 1]); things.push([of(LAND[leg.land].verge, k + 9), k * 17 - 4.5, 11.8, 0.9]); things.push(['lamp', k * 15.5 + 7.2, 8.6, 1]); }
    const w1 = pace(9, 13), w2 = pace(3, 11), w3 = pace(17, 30);
    things.push(['stall', 6.4, 9.2, 1], ['bench', -8.4, 8.5, 1], ['bench', 19, 8.5, 1], ['lady1', 3.7, 8.0, 1], ['gent0', 4.75, 8.15, -1], ['dog', -7.2, 7.0, 1], ['stall', -46, 9.1, 1], ['lady0', 27, 7.7, 1], ['gent1', 21.5, 7.9, -1], ['child0', 9.9, 7.5, 1]);
    if (!small) things.push(['porter', air.calm ? 15 : 34 - w3[0], 6.0, w3[1] > 0 ? -1 : 1], ['gent0', -21, 7.8, 1], ['lady2', -19.6, 7.6, -1], ['lady0', -33, 8, 1], ['gent1', 42, 7.6, -1]);
    things.push(['lady2', air.calm ? -5.6 : -17 + w1[0], 6.6, w1[1]], ['gent0', air.calm ? 14 : 24 - w2[0], 7.2, -w2[1]]);
    // The chai seller comes along the train to your window, and stays while you do.
    const come = air.calm ? 1 : smooth(3, 13, air.halt); things.push(['seller', -11 + come * 12.6, 3.7 + (1 - come) * 0.7, 1]);
    // In a phone's narrow window the name stands further back and in the middle, clear of the curtains.
    const slim = Math.max(0, Math.min(1, (0.95 - reach) / 0.35)); things.push([board, -1.6 + slim * 1.25, 7.0 + slim * 2.6, 1], [board, 56, 7.2, 1], [board, -58, 7.2, 1]);
    things.sort((a, b) => b[2] - a[2]);
    for (const [name, dx, z, size] of things) {
      const x = st.x + dx, out = z > 10; if (Math.abs(x - cam) > z * reach + 16) continue;
      const walking = !air.calm && (name === 'porter' || (name === 'lady2' && z === 6.6) || (name === 'gent0' && z === 7.2) || (name === 'seller' && come < 1 && come > 0));
      if (!out) shadow(x, base, z, sprites[name].w * (/^(lady|gent|seller|porter)/.test(name) ? 0.75 : 1), 0.45, PLATFORM_DROP);
      put(name, x, (out ? foot : base) + (walking ? Math.abs(Math.sin(air.t * 4.4 + dx)) * 0.03 : 0), z, hash(dx), out ? 0.2 : 0, size);
      if (name === 'lamp') light(x + 0.46, base + 3.94, z - 0.05, 3.2, 0.12 + air.glow);
      if (name === 'stall') light(x, base + 1.7, z - 0.05, 4.6, 0.05 + air.glow * 0.5);
    }
  }
  // Masts carry the overhead line; none inside a tunnel, and none in the hills.
  if (leg.land === 'jungle' || leg.land === 'tea' || leg.land === 'desert' || leg.land === 'hima') return n;
  const half = 4.9 * reach + 4;
  for (let i = Math.floor((cam - half) / 54); i <= Math.ceil((cam + half) / 54); i++) {
    const x = i * 54 + 27; const t = line.feature('tunnel', x - 4, x + 4);
    if (!t && !line.stations.some((s) => Math.abs(s.x - x) < 9)) put('mast', x, -3.5, 4.9, 0, 0);
  }
  return n;
}
export const hasWires = (leg: Leg) => leg.land !== 'jungle';
