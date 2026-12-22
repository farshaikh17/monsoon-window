import type { Mix, RainLevel, TimeOfDay, WindowState } from '../types';

/** A calm view that starts with one tap: a place on a line, its weather and light, and how it should sound. */
export interface Mood { id: string; name: string; say: string; station: number; /** Metres out from that station. */ x: number; time: TimeOfDay; rain: RainLevel; window: WindowState; mix: Mix; breathe?: boolean }
const mix = (rain: number, train: number, music: number): Mix => ({ rain, train, music, voice: 0 });
export const MOODS: Mood[] = [
  { id: 'rain', name: 'Night rain', say: 'Rain on the glass, village lights. Good for sleep', station: 2, x: 1100, time: 'night', rain: 'steady', window: 'closed', mix: mix(0.95, 0.5, 0) },
  { id: 'ganga', name: 'Morning on the Ganga', say: 'The ghats of Varanasi, and a flute', station: 58, x: 1000, time: 'dawn', rain: 'clear', window: 'open', mix: mix(0.6, 0.45, 0.7) },
  { id: 'mist', name: 'Tea in the mist', say: 'Darjeeling at first light. Breathe with it', station: 67, x: 560, time: 'dawn', rain: 'clear', window: 'open', mix: mix(0.6, 0.4, 0.6), breathe: true },
  { id: 'snow', name: 'Kashmir snow', say: 'Falling snow, and hardly a sound', station: 41, x: 500, time: 'day', rain: 'snow', window: 'closed', mix: mix(0.6, 0.35, 0) },
  { id: 'sea', name: 'Evening by the sea', say: 'Waves under the Pamban bridge', station: 24, x: 900, time: 'dusk', rain: 'clear', window: 'open', mix: mix(0.7, 0.45, 0.55) },
  { id: 'stars', name: 'Desert stars', say: 'Jaisalmer by night, with nobody about', station: 34, x: 1200, time: 'night', rain: 'clear', window: 'open', mix: mix(0.7, 0.45, 0.6) },
  { id: 'mustard', name: 'Mustard fields', say: 'A slow winter afternoon near Mathura', station: 46, x: 900, time: 'day', rain: 'clear', window: 'open', mix: mix(0.6, 0.55, 0.5) },
  { id: 'monsoon', name: 'The monsoon', say: 'A downpour on the ghats, tin roof and all', station: 75, x: 260, time: 'day', rain: 'downpour', window: 'closed', mix: mix(1, 0.45, 0) },
];
export const moodById = (id: string | null | undefined): Mood | undefined => MOODS.find((m) => m.id === id);
export const readMood = (hash: string): Mood | undefined => moodById(new URLSearchParams(hash.replace(/^#/, '')).get('mood'));
/** Seconds of open country between stations, and at each platform, when the train looks after itself. */
export const ROAM = { ride: 420, halt: 24, light: 480 };
