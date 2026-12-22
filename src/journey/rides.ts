import { isTrain, type TrainId } from './trains';

/** The rides a passenger has finished, kept on their own device. */
export interface Ride {
  from: number;
  to: number;
  minutes: number;
  task: string;
  /** Milliseconds since 1970, when the train came in. */
  at: number;
  /** Which train it was; rides from before there was a choice have none. */
  train?: TrainId;
}

const KEY = 'monsoon-window.rides';

export function parseRides(raw: string | null, stations: number): Ride[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list)) return [];
    const ok = (n: unknown, max: number) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < max;
    return list.filter((r) => r && ok(r.from, stations) && ok(r.to, stations) && ok(r.minutes, 1000) && typeof r.at === 'number' && Number.isFinite(r.at))
      .map((r) => ({ from: r.from, to: r.to, minutes: r.minutes, task: typeof r.task === 'string' ? r.task.slice(0, 80) : '', at: r.at, ...(isTrain(r.train) ? { train: r.train } : {}) }));
  } catch { return []; }
}
export function loadRides(stations: number): Ride[] {
  try { return parseRides(localStorage.getItem(KEY), stations); } catch { return []; }
}
export function saveRides(rides: Ride[]) {
  try { localStorage.setItem(KEY, JSON.stringify(rides.slice(-1000))); } catch { /* private window: rides last until it closes */ }
}

const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

export interface Tally { rides: number; minutes: number; today: number; days: number; stamps: Set<number> }
export function tally(rides: Ride[], now: number): Tally {
  const today = dayKey(now);
  return {
    rides: rides.length,
    minutes: rides.reduce((a, r) => a + r.minutes, 0),
    today: rides.filter((r) => dayKey(r.at) === today).reduce((a, r) => a + r.minutes, 0),
    days: new Set(rides.map((r) => dayKey(r.at))).size,
    stamps: new Set(rides.flatMap((r) => [r.from, r.to])),
  };
}
export function describeMinutes(m: number): string {
  const h = Math.floor(m / 60), r = m % 60;
  return h === 0 ? `${r} min` : r === 0 ? `${h} hr` : `${h} hr ${r} min`;
}
/** Minutes ridden on each of the last seven days, today last. */
export function week(rides: Ride[], now: number): { day: number; minutes: number }[] {
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - 6 + i); const k = dayKey(d.getTime()); return { day: d.getTime(), minutes: rides.filter((r) => dayKey(r.at) === k).reduce((a, r) => a + r.minutes, 0) }; });
}
