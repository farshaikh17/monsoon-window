import { describe, it, expect } from 'vitest';
import { Line, Meet, approachVelocity, cruiseVelocity } from '../src/journey/world';
import { ROUTES, STATIONS, nextStationIndex, routeOf } from '../src/journey/stations';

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
  it('returns to the first station after the last', () => { for (const r of ROUTES) expect(nextStationIndex(r.end - 1)).toBe(r.first); expect(ROUTES.at(-1)!.end).toBe(STATIONS.length); expect(routeOf(13).id).toBe('nilgiri'); });
  it('puts crossings and roads only in open country', () => {
    for (let i = 0; i < STATIONS.length; i++) { const l = new Line(i); l.depart(); for (const g of l.crossings(0, 9000)) { expect(l.feature('river', g - 60, g + 60)).toBeNull(); expect(l.feature('tunnel', g - 60, g + 60)).toBeNull(); } for (let x = 0; x < 6000; x += 90) { const r = l.road(x); if (r) expect(l.feature('river', r.from, r.to)).toBeNull(); } }
  });
  it('meets a train going the other way, clear of tunnels and stations', () => {
    const l = new Line(0), m = new Meet(() => 0.5); l.depart(); let met = 0; for (let t = 0; t < 1500; t += 0.05) { l.step(0.05, 'cruising'); if (m.step(0.05, l)) { met++; expect(l.tunnelDepth()).toBe(0); } } expect(met).toBeGreaterThan(1);
  });
  it('climbs more slowly in the hills', () => { const l = new Line(15); l.depart(); run(l, 40, 'cruising'); expect(l.v).toBeCloseTo(14 * 0.6); });
});
