import { STATIONS } from './stations';

/** A train two people can be on at once. The link itself holds everything; there is no server. */
export interface Invite { station: number; minutes: number; /** Milliseconds since 1970. */ departs: number }

export const writeInvite = (i: Invite) => `${i.station}.${i.minutes}.${Math.round(i.departs / 1000).toString(36)}`;
export function readInvite(hash: string): Invite | null {
  const raw = new URLSearchParams(hash.replace(/^#/, '')).get('j'), m = raw?.match(/^(\d{1,2})\.(\d{1,3})\.([0-9a-z]{4,8})$/); if (!m) return null;
  const station = +m[1], minutes = +m[2], departs = parseInt(m[3], 36) * 1000;
  return station < STATIONS.length && minutes >= 1 && minutes <= 120 ? { station, minutes, departs } : null;
}
/** Where that train is now. */
export function whereIs(i: Invite, now: number): { state: 'waiting' | 'running' | 'gone'; seconds: number } {
  const s = (now - i.departs) / 1000; if (s < 0) return s < -3600 ? { state: 'gone', seconds: 0 } : { state: 'waiting', seconds: -s };
  return s < i.minutes * 60 - 45 ? { state: 'running', seconds: s } : { state: 'gone', seconds: s };
}

/** The light outside a real window at this hour. */
export function lightAt(d: Date) { const h = d.getHours() + d.getMinutes() / 60; return h < 5 ? 'night' : h < 8 ? 'dawn' : h < 17 ? 'day' : h < 19.5 ? 'dusk' : 'night'; }
