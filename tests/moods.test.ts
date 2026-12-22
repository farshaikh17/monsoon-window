import { existsSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { MOODS, moodById, readMood } from '../src/journey/moods';
import { STATIONS, routeOf } from '../src/journey/stations';
import { Line } from '../src/journey/world';
import { moodPicture } from '../src/ui/zen';
import { RIDES, ridePage } from '../share-pages';
import { deserializePreset } from '../src/preset';

describe('Calm views', () => {
  it('starts each one in open country, in weather that place can have', () => {
    for (const m of MOODS) { expect(routeOf(m.station).sky, m.id).toContain(m.rain); const l = new Line(m.station); l.depart(); l.cutTo(m.x); expect(l.v, m.id).toBeGreaterThan(5); expect(l.tunnelDepth(), m.id).toBe(0); expect(moodPicture(m.id), m.id).toBeTruthy(); }
  });
  it('opens from a link, and ignores a link to nowhere', () => { expect(readMood('#mood=ganga')?.id).toBe('ganga'); expect(readMood('#mood=<x>')).toBeUndefined(); expect(readMood('')).toBeUndefined(); expect(moodById(null)).toBeUndefined(); });
  it('has a page and a picture for everything that can be sent', () => {
    expect(new Set(RIDES.map((r) => r.id)).size).toBe(RIDES.length);
    for (const r of RIDES) {
      const f = `public/share/${r.id}.jpg`; expect(existsSync(f), f).toBe(true); expect(readFileSync(f).length).toBeLessThan(300_000); expect(ridePage(r)).toContain(`/share/${r.id}.jpg`);
      const mood = readMood(`#${r.to}`), at = deserializePreset(`#${r.to}`).stationIndex; expect(mood ? mood.id === r.id : at !== undefined && at < STATIONS.length, r.id).toBe(true);
    }
  });
  it('can always reach the next station, on every line, for as long as the night lasts', () => {
    for (let i = 0; i < STATIONS.length; i++) { const l = new Line(i); l.depart(); for (let t = 0; t < 420; t += 0.05) l.step(0.05, 'cruising'); let t = 0, came = false; while (t < 600 && !came) { l.tryPlaceStation(i); came = l.step(0.05, 'cruising'); t += 0.05; } expect(came, STATIONS[i].name).toBe(true); }
  });
});
