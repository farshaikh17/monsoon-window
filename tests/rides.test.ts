import { describe, it, expect } from 'vitest';
import { describeMinutes, parseRides, tally, week } from '../src/journey/rides';
import { LEGS, STATIONS, nextStationIndex } from '../src/journey/stations';
import { Line } from '../src/journey/world';

describe('Rides kept on the device', () => {
  const at = new Date(2026, 6, 10, 9).getTime();
  it('drops anything damaged and keeps the rest', () => {
    const good = { from: 0, to: 1, minutes: 25, task: 'Essay', at };
    expect(parseRides(JSON.stringify([good, null, { from: 99, to: 1, minutes: 5, at }, { from: 0 }]), 13)).toEqual([good]);
    expect(parseRides('not json', 13)).toEqual([]); expect(parseRides(null, 13)).toEqual([]); expect(parseRides('{}', 13)).toEqual([]);
  });
  it('adds up time, days and stamps', () => {
    const t = tally([{ from: 0, to: 1, minutes: 25, task: '', at: at - 86400000 }, { from: 1, to: 2, minutes: 45, task: '', at }], at);
    expect(t).toMatchObject({ rides: 2, minutes: 70, today: 45, days: 2 }); expect([...t.stamps].sort()).toEqual([0, 1, 2]);
  });
  it('lays out the last seven days', () => { const w = week([{ from: 0, to: 1, minutes: 25, task: '', at: at - 86400000 }, { from: 1, to: 2, minutes: 45, task: '', at }], at); expect(w.map((d) => d.minutes)).toEqual([0, 0, 0, 0, 0, 25, 45]); });
  it('writes durations plainly', () => { expect(describeMinutes(45)).toBe('45 min'); expect(describeMinutes(60)).toBe('1 hr'); expect(describeMinutes(135)).toBe('2 hr 15 min'); });
});

describe('Every leg of the line', () => {
  it('has a stretch for each station', () => expect(LEGS).toHaveLength(STATIONS.length));
  it.each(STATIONS.map((s, i) => [s.name, i] as const))('from %s a 15 minute ride ends at the platform on time', (_n, i) => {
    const l = new Line(i); l.depart(); let t = 0, placed = false;
    while (t < 1000) { if (t > 780) l.reserve(); if (t > 900 - l.stopSeconds()) placed = l.tryPlaceStation(nextStationIndex(i)); if (l.step(1 / 20, 'cruising')) break; t += 1 / 20; }
    expect(placed).toBe(true); expect(Math.abs(t - 900)).toBeLessThan(8);
  });
  it('keeps the eye level at platforms and climbs on the viaduct', () => {
    const l = new Line(4); expect(l.eye()).toBeCloseTo(3.1); l.depart(); l.x = 700; expect(l.eye()).toBeGreaterThan(15);
  });
});
