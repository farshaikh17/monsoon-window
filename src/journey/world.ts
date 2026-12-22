import type { TrainSpeed } from '../types';
import { LEGS, Leg } from './stations';

/** Metres. The line runs along x; z is distance out from the window. */
export interface Span {
  from: number;
  to: number;
}

export const ACCEL = 1.3;
export const BRAKE = 1.1;

export function cruiseVelocity(speed: TrainSpeed): number {
  return speed === 'idle' ? 0 : speed === 'cruising' ? 14 : 25;
}

/** Fastest speed from which the train can still stop in the distance left. */
export function approachVelocity(distanceLeft: number): number {
  return Math.sqrt(2 * BRAKE * Math.max(0, distanceLeft));
}

export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * The position and speed of the train, and which rivers, tunnels and
 * platforms are on the line. Knows nothing about drawing or sound.
 */
export class Line {
  x = 0;
  v = 0;
  /** Where the last departure was from; features are laid out from here. */
  origin = 0;
  leg: Leg;
  stations: { x: number; index: number }[];
  private clearFrom = Infinity;
  private target: number | null = null;

  constructor(stationIndex: number) {
    this.stations = [{ x: 0, index: stationIndex }];
    this.leg = LEGS[stationIndex];
  }

  depart() {
    this.origin = this.x;
    this.leg = LEGS[this.stations[this.stations.length - 1].index];
    this.clearFrom = Infinity;
    this.target = null;
  }

  /** Keep the line ahead free of tunnels and rivers so a station can fit. */
  reserve() {
    if (this.clearFrom === Infinity) this.clearFrom = this.x + 260;
  }

  get stopping(): boolean {
    return this.target !== null;
  }

  /** Seconds from the platform being placed to standstill, at this speed. */
  stopSeconds(): number {
    return Math.max(this.v, 9) / BRAKE + 4;
  }

  /** Puts the next platform on the line, once there is open country for it. */
  tryPlaceStation(index: number): boolean {
    if (this.target !== null) return true;
    this.reserve();
    const x = this.x + Math.max(120, (this.v * this.v) / (2 * BRAKE) + 34);
    const near = { from: this.x - 60, to: x + 260 };
    for (const f of [this.feature('river', near.from, near.to), this.feature('tunnel', near.from, near.to)]) {
      if (f) return false;
    }
    this.target = x;
    this.stations = [...this.stations.slice(-1), { x, index }];
    return true;
  }

  /** Straight to the platform, for viewers who asked for no motion. */
  cutToStation(index: number) {
    this.reserve();
    this.x = this.clearFrom + 600;
    this.v = 0;
    this.target = null;
    this.stations = [{ x: this.x, index }];
  }

  /** Straight to open country. */
  cutToOpen() {
    this.x = this.origin + 300;
    this.v = 0;
  }

  /** Advances the train. Returns true on the step it comes to rest at a platform. */
  step(dt: number, speed: TrainSpeed): boolean {
    let want = cruiseVelocity(speed);
    if (this.target !== null) {
      want = Math.min(cruiseVelocity(speed === 'idle' ? 'cruising' : speed), approachVelocity(this.target - this.x));
    }
    if (this.v < want) this.v = Math.min(want, this.v + ACCEL * dt);
    else this.v = Math.max(want, this.v - (this.target !== null ? 9 : 2.2) * dt);
    this.x += this.v * dt;
    if (this.target !== null && this.target - this.x < 0.04) {
      this.x = this.target;
      this.v = 0;
      this.target = null;
      return true;
    }
    return false;
  }

  /** The first river or tunnel overlapping [from, to], if any. */
  feature(kind: 'river' | 'tunnel', from: number, to: number): Span | null {
    const f = kind === 'river' ? this.leg.river : this.leg.tunnel, CYCLE = this.leg.cycle;
    if (!f) return null;
    const k0 = Math.max(0, Math.floor((from - this.origin - f.to) / CYCLE));
    for (let k = k0; k <= k0 + 1; k++) {
      const a = this.origin + k * CYCLE + f.from;
      const b = this.origin + k * CYCLE + f.to;
      if (b >= from && a <= to && a < this.clearFrom) return { from: a, to: b };
    }
    return null;
  }

  /** 0 in the open, 1 well inside a tunnel. */
  tunnelDepth(): number {
    const t = this.feature('tunnel', this.x - 20, this.x + 20);
    if (!t) return 0;
    return Math.max(0, Math.min(1, Math.min(this.x - t.from, t.to - this.x) / 14 + 0.5));
  }

  /** Height of the eye above the fields: the line runs on banks and, once, a tall viaduct. */
  eye(): number {
    const smooth = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
    let rise = 0;
    const i = Math.floor(this.x / 240), f = this.x / 240 - i;
    rise = 2.6 * (hash(i) + (hash(i + 1) - hash(i)) * smooth(f));
    for (const s of this.stations) rise *= smooth((Math.abs(this.x - s.x) - 80) / 160);
    const t = this.feature('tunnel', this.x - 260, this.x + 260);
    if (t) rise *= smooth((Math.max(t.from - this.x, this.x - t.to) - 90) / 150);
    const r = this.leg.high ? this.feature('river', this.x - 480, this.x + 480) : null;
    if (r) { const h = smooth((this.x - r.from + 380) / 240) * smooth((r.to + 380 - this.x) / 240); rise += h * 15; }
    return 3.1 + rise;
  }

  onBridge(): boolean {
    const r = this.feature('river', this.x, this.x);
    return r !== null;
  }
}
