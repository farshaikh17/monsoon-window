import type { TimeOfDay } from '../types';

/** The radio improvises. Each part of the day has its own raga, given here as semitones above Sa. */
export interface Raga { name: string; notes: number[]; rest: number[] }
export const RAGAS: Record<TimeOfDay, Raga> = {
  dawn: { name: 'Ahir Bhairav', notes: [0, 1, 4, 5, 7, 9, 10], rest: [0, 5, 7] },
  day: { name: 'Megh', notes: [0, 2, 5, 7, 10], rest: [0, 2, 7] },
  dusk: { name: 'Desh', notes: [0, 2, 5, 7, 11], rest: [0, 2, 7] },
  night: { name: 'Malkauns', notes: [0, 3, 5, 8, 10], rest: [0, 5] },
};

/** One held or passing note: semitones above Sa, seconds from the start of the phrase, seconds long. */
export interface Note { semi: number; at: number; len: number }

/** Degree of the scale to semitones, across octaves. */
const semi = (r: Raga, d: number) => r.notes[((d % r.notes.length) + r.notes.length) % r.notes.length] + 12 * Math.floor(d / r.notes.length);

/** A flute phrase: walks by small steps from one resting note to another, and lingers there. */
export function phrase(raga: Raga, rnd: () => number): Note[] {
  const n = raga.notes.length, out: Note[] = []; let d = Math.floor(rnd() * (n + 2)) - 1, t = 0;
  const steps = 3 + Math.floor(rnd() * 5), rise = rnd() < 0.5 ? 1 : -1;
  for (let i = 0; i < steps; i++) {
    const len = rnd() < 0.28 ? 1.3 + rnd() * 1.1 : 0.32 + rnd() * 0.5; out.push({ semi: semi(raga, d), at: t, len }); t += len;
    const way = i < steps / 2 ? rise : -rise; d += rnd() < 0.78 ? way : -way; if (rnd() < 0.16) d += way;
    d = Math.max(-3, Math.min(n + 4, d));
  }
  while (!raga.rest.includes(((semi(raga, d) % 12) + 12) % 12)) d -= 1;
  out.push({ semi: semi(raga, d), at: t, len: 2.4 + rnd() * 2 }); return out;
}
/** A short answer on the santoor: a run of light, even strokes. */
export function answer(raga: Raga, rnd: () => number): Note[] {
  const out: Note[] = [], n = 4 + Math.floor(rnd() * 5), up = rnd() < 0.6 ? 1 : -1, step = 0.2 + rnd() * 0.08; let d = Math.floor(rnd() * raga.notes.length);
  for (let i = 0; i < n; i++) { out.push({ semi: semi(raga, d) + 12, at: i * step * (i === n - 1 ? 1.15 : 1), len: 2 }); d += rnd() < 0.8 ? up : -up; }
  return out;
}
