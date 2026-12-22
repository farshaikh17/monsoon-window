import type { LampState, WindowState } from '../types';

/** How much of the storm the window lets through, as a lowpass cutoff in Hz. */
export function calculateWindowFilterCutoff(w: WindowState): number {
  return w === 'closed' ? 650 : w === 'half' ? 3500 : 12000;
}
export function calculateLampHumGain(lamp: LampState): number {
  return lamp === 'on' ? 0.012 : 0;
}
/** Seconds between rail joints at a speed in m/s: thirteen-metre rails. */
export function jointInterval(v: number): number {
  return v < 0.6 ? Infinity : 13 / v;
}
