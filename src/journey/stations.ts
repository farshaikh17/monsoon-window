import type { Span } from './world';

export interface Station {
  name: string;
  /** As painted on the platform board. */
  devanagari: string;
  /** Said on arrival. */
  note: string;
  /** Drawing on the station's stamp: SVG path data in a 48 by 48 box. */
  stamp: string;
}

/** Stations on the Konkan Railway, north to south. */
export const STATIONS: Station[] = [
  { name: 'Roha', devanagari: 'रोहा', note: 'The Konkan Railway begins here.', stamp: 'M12 42l8-34M36 42l-8-34M13 36h22M15 28h18M17 20h14M18.5 13h11' },
  { name: 'Mangaon', devanagari: 'माणगाव', note: 'Red earth, green hills, and the ghats close on the left.', stamp: 'M4 40l14-20 6 7 8-13 12 26zM32 14V6l7 2.5-7 2.5' },
  { name: 'Khed', devanagari: 'खेड', note: 'You came through the hill to get here.', stamp: 'M6 40V26a18 18 0 0 1 36 0v14M14 40V28a10 10 0 0 1 20 0v12M3 40h42M21 40l3-8 3 8' },
  { name: 'Chiplun', devanagari: 'चिपळूण', note: 'Across the Vashishti, high with rain.', stamp: 'M3 20h42M8 20v14M24 20v14M40 20v14M8 20a8 9 0 0 1 16 0 8 9 0 0 1 16 0M3 39c5-4 8 4 13 0s8 4 13 0 8 4 16 0' },
  { name: 'Ratnagiri', devanagari: 'रत्नागिरी', note: 'Mango country. The longest tunnel on the line, 6.5 km, is just behind you.', stamp: 'M27 13c13 2 16 12 11 20s-17 10-25 3S8 17 27 13zM27 13c0-4 2-6 6-8M27 11c-6-4-11-4-15-2 4 4 10 5 15 2' },
  { name: 'Rajapur Road', devanagari: 'राजापूर रोड', note: 'You crossed the Panval valley on a viaduct 64 metres tall.', stamp: 'M3 11h42M10 11v31M24 11v31M38 11v31M7 42h6M21 42h6M35 42h6M14 5h20v6H14z' },
  { name: 'Kankavli', devanagari: 'कणकवली', note: 'Paddy to the edge of the platform.', stamp: 'M24 43V14M24 20c-6 0-9-3-10-8 6 0 9 3 10 8zM24 20c6 0 9-3 10-8-6 0-9 3-10 8zM24 31c-6 0-9-3-10-8 6 0 9 3 10 8zM24 31c6 0 9-3 10-8-6 0-9 3-10 8z' },
  { name: 'Sindhudurg', devanagari: 'सिंधुदुर्ग', note: 'Named for the fort that stands in the sea.', stamp: 'M7 32V16h5v4h5v-4h5v4h4v-4h5v4h5v-4h5v16M21 32v-5a3 3 0 0 1 6 0v5M3 38c5-4 8 4 13 0s8 4 13 0 8 4 16 0' },
  { name: 'Kudal', devanagari: 'कुडाळ', note: 'Coconut shade, eleven kilometres on.', stamp: 'M24 43c0-10 1-17 3-23M27 20c-8-6-15-3-17 3M27 20c-4-9-12-10-17-7M27 20c2-9 9-11 14-8M27 20c7-4 13-1 14 5' },
  { name: 'Sawantwadi Road', devanagari: 'सावंतवाडी रोड', note: 'Last big stop before Goa.', stamp: 'M11 17h26c0 10-9 16-13 25-4-9-13-15-13-25zM20 17v-8h8v8M14 24h20' },
  { name: 'Thivim', devanagari: 'थिवीं', note: 'You are in Goa now.', stamp: 'M31 9c9 2 10 13 2 15-6 2-6 6-10 11-6 7-17 0-13-9S20 7 31 9zM26 17c-4 1-7 4-9 8' },
  { name: 'Karmali', devanagari: 'करमळी', note: 'Over the Mandovi. The churches of Old Goa are close by.', stamp: 'M9 42V24l8-6 7-9 7 9 8 6v18zM24 3v7M21 5.5h6M20 42v-9a4 4 0 0 1 8 0v9M24 20v4' },
  { name: 'Madgaon', devanagari: 'मडगाव', note: 'Over the wide Zuari, and the end of the ride.', stamp: 'M24 14a10 10 0 1 0 .01 0zM24 3v6M24 39v6M3 24h6M39 24h6M9 9l4 4M35 35l4 4M9 39l4-4M35 13l4-4' },
];

/** What lies between a station and the next one. Distances are metres from departure. */
export interface Leg {
  cycle: number;
  river: Span;
  tunnel: Span | null;
  /** The river is crossed on a tall viaduct. */
  high?: boolean;
  /** 0 to 1: how much of the country is palms and how much is villages. */
  palms: number;
  villages: number;
  /** Height of the hills, 1 being usual. */
  hills: number;
  goa?: boolean;
}
export const LEGS: Leg[] = [
  { cycle: 2200, river: { from: 480, to: 760 }, tunnel: { from: 1420, to: 1620 }, palms: 0.4, villages: 0.6, hills: 1 },
  { cycle: 2500, river: { from: 1500, to: 1660 }, tunnel: { from: 640, to: 1000 }, palms: 0.2, villages: 0.4, hills: 1.45 },
  { cycle: 2300, river: { from: 460, to: 900 }, tunnel: { from: 1560, to: 1700 }, palms: 0.35, villages: 0.6, hills: 1.3 },
  { cycle: 2800, river: { from: 1900, to: 2080 }, tunnel: { from: 620, to: 1240 }, palms: 0.4, villages: 0.4, hills: 1.35 },
  { cycle: 2500, river: { from: 660, to: 740 }, tunnel: { from: 1500, to: 1720 }, high: true, palms: 0.45, villages: 0.4, hills: 1.3 },
  { cycle: 2200, river: { from: 700, to: 900 }, tunnel: { from: 1440, to: 1560 }, palms: 0.45, villages: 0.7, hills: 1 },
  { cycle: 2100, river: { from: 520, to: 720 }, tunnel: null, palms: 0.5, villages: 0.9, hills: 0.8 },
  { cycle: 2200, river: { from: 900, to: 1240 }, tunnel: null, palms: 0.85, villages: 0.6, hills: 0.7 },
  { cycle: 2300, river: { from: 560, to: 800 }, tunnel: { from: 1500, to: 1620 }, palms: 0.8, villages: 0.6, hills: 1.05 },
  { cycle: 2200, river: { from: 640, to: 960 }, tunnel: { from: 1540, to: 1660 }, palms: 0.7, villages: 0.7, hills: 0.9, goa: true },
  { cycle: 2300, river: { from: 420, to: 1120 }, tunnel: null, palms: 0.9, villages: 0.7, hills: 0.5, goa: true },
  { cycle: 2400, river: { from: 440, to: 1160 }, tunnel: { from: 1700, to: 1800 }, palms: 0.9, villages: 0.8, hills: 0.55, goa: true },
  { cycle: 2400, river: { from: 500, to: 900 }, tunnel: { from: 1560, to: 1720 }, palms: 0.6, villages: 0.6, hills: 1, goa: true },
];

export function nextStationIndex(index: number): number {
  return (index + 1) % STATIONS.length;
}
