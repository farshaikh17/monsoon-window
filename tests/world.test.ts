import { describe, it, expect } from 'vitest';
import { Line, approachVelocity, cruiseVelocity } from '../src/journey/world';
import { STATIONS, nextStationIndex } from '../src/journey/stations';

const run = (l: Line, seconds: number, speed: 'idle' | 'cruising' | 'express') => {
  for (let i = 0; i < seconds * 60; i++) if (l.step(1 / 60, speed)) return i / 60;
  return null;
};

describe('The line', () => {
  it('gathers speed and stops when the chain is pulled', () => {
    const l = new Line(0); l.depart();
    run(l, 30, 'cruising'); expect(l.v).toBeCloseTo(cruiseVelocity('cruising'));
    run(l, 20, 'idle'); expect(l.v).toBe(0);
  });

  it.each(['cruising', 'express'] as const)('comes to rest exactly at the platform at %s speed', (speed) => {
    for (const ride of [3, 25, 47, 95, 140, 300]) {
      const l = new Line(0); l.depart(); run(l, ride, speed);
      let waited = 0;
      while (!l.tryPlaceStation(1)) { run(l, 0.5, speed); if ((waited += 0.5) > 70) throw new Error('no room for a station'); }
      const took = run(l, 90, speed);
      expect(took).not.toBeNull();
      const s = l.stations[l.stations.length - 1];
      expect(s.index).toBe(1); expect(l.x).toBe(s.x); expect(l.v).toBe(0);
    }
  });

  it('never puts a platform in a river or a tunnel', () => {
    for (let ride = 5; ride < 400; ride += 7) {
      const l = new Line(0); l.depart(); run(l, ride, 'cruising');
      for (let i = 0; i < 200 && !l.tryPlaceStation(1); i++) run(l, 0.5, 'cruising');
      const x = l.stations[l.stations.length - 1].x;
      expect(l.feature('river', x - 60, x + 60)).toBeNull(); expect(l.feature('tunnel', x - 60, x + 60)).toBeNull();
    }
  });

  it('passes a river and a tunnel early in a ride', () => {
    const l = new Line(0); l.depart(); let river = false, tunnel = false;
    for (let i = 0; i < 150; i++) { run(l, 1, 'cruising'); river ||= l.onBridge(); tunnel ||= l.tunnelDepth() === 1; }
    expect(river).toBe(true); expect(tunnel).toBe(true);
  });

  it('brakes to nothing at zero distance', () => { expect(approachVelocity(0)).toBe(0); expect(approachVelocity(-5)).toBe(0); });
  it('returns to the first station after the last', () => { expect(nextStationIndex(STATIONS.length - 1)).toBe(0); });
});
