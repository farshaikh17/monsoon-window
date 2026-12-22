import { describe, it, expect } from 'vitest';
import { LEVELS, Pace } from '../src/graphics/pace';

/** Runs a machine whose cost for a frame depends on the level, on a 60 Hz screen. */
function run(p: Pace, cost: (level: number) => number, seconds: number) {
  let t = 0, done = -1, frames = 0, busy = 0;
  for (; t < seconds * 1000; t += 1000 / 60) {
    if (done >= 0) { if (t < done) continue; done = -1; p.finished(t); }
    if (p.due(t)) { p.started(t); const c = cost(p.level); done = t + c; busy += c; frames++; }
  }
  return { fps: frames / seconds, busy: busy / (seconds * 1000) };
}
describe('Keeping the drawing within reach of the machine', () => {
  it('climbs to the finest picture on a fast machine, and never passes 31 frames a second', () => { const p = new Pace(), r = run(p, () => 4, 30); expect(p.level).toBe(LEVELS.length - 1); expect(r.fps).toBeGreaterThan(27); expect(r.fps).toBeLessThan(31); });
  it('settles where a middling machine is comfortable', () => { const p = new Pace(); run(p, (l) => [6, 11, 15, 40, 70][l], 60); expect(p.level).toBe(2); expect(p.ceiling).toBe(2); });
  it('leaves a very slow machine at least half its time', () => { const p = new Pace(), r = run(p, (l) => [300, 500, 900, 2000, 4000][l], 60); expect(p.level).toBe(0); expect(r.busy).toBeLessThan(0.55); });
  it('starts again from the lightest after a crash and stays there', () => { const p = new Pace(); run(p, () => 4, 30); p.reset(); run(p, () => 4, 30); expect(p.level).toBe(0); });
});
