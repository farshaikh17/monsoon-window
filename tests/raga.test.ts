import { describe, it, expect } from 'vitest';
import { answer, phrase, RAGAS } from '../src/audio/raga';

describe('Radio', () => {
  it.each(Object.entries(RAGAS))('never leaves the raga at %s, and comes to rest', (_t, raga) => {
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), pc = (n: number) => ((n % 12) + 12) % 12;
    for (let i = 0; i < 400; i++) {
      const p = phrase(raga, rnd);
      for (const n of [...p, ...answer(raga, rnd)]) { expect(raga.notes).toContain(pc(n.semi)); expect(n.semi).toBeGreaterThan(-20); expect(n.semi).toBeLessThan(38); }
      expect(raga.rest).toContain(pc(p[p.length - 1].semi)); for (let k = 1; k < p.length; k++) expect(p[k].at).toBeCloseTo(p[k - 1].at + p[k - 1].len);
    }
  });
});
