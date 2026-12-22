export interface Station {
  name: string;
  /** As painted on the platform board. */
  devanagari: string;
}

/** Stations on the Konkan Railway, north to south. */
export const STATIONS: Station[] = [
  { name: 'Roha', devanagari: 'रोहा' },
  { name: 'Mangaon', devanagari: 'माणगाव' },
  { name: 'Khed', devanagari: 'खेड' },
  { name: 'Chiplun', devanagari: 'चिपळूण' },
  { name: 'Ratnagiri', devanagari: 'रत्नागिरी' },
  { name: 'Rajapur Road', devanagari: 'राजापूर रोड' },
  { name: 'Kankavli', devanagari: 'कणकवली' },
  { name: 'Sindhudurg', devanagari: 'सिंधुदुर्ग' },
  { name: 'Kudal', devanagari: 'कुडाळ' },
  { name: 'Sawantwadi Road', devanagari: 'सावंतवाडी रोड' },
  { name: 'Thivim', devanagari: 'थिवीं' },
  { name: 'Karmali', devanagari: 'करमळी' },
  { name: 'Madgaon', devanagari: 'मडगाव' },
];

export function nextStationIndex(index: number): number {
  return (index + 1) % STATIONS.length;
}
