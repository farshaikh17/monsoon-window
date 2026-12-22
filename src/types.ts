export type WindowState = 'closed' | 'half' | 'open';
export type LampState = 'off' | 'on';
export type TrainSpeed = 'idle' | 'cruising' | 'express';
export type TimeOfDay = 'day' | 'dusk' | 'night';
/** station: standing at a platform. riding: under way. arriving: slowing into the next station. */
export type RidePhase = 'station' | 'riding' | 'arriving';

export interface CompartmentState {
  window: WindowState;
  lamp: LampState;
  speed: TrainSpeed;
  time: TimeOfDay;
  muted: boolean;
  volume: number;
  reducedMotion: boolean;
  timerActive: boolean;
  timerDurationMinutes: number;
  timerRemainingSeconds: number;
  audioInitialized: boolean;
  phase: RidePhase;
  /** A ride with no timer: it only ends when the passenger asks to stop. */
  openEnded: boolean;
  /** The passenger has asked to get off, or time is up; the train stops as soon as there is room. */
  stopRequested: boolean;
  /** Index into STATIONS of the last station the train stood at. */
  stationIndex: number;
}

export const defaultState: CompartmentState = {
  window: 'closed',
  lamp: 'off',
  speed: 'cruising',
  time: 'day',
  muted: false,
  volume: 0.75,
  reducedMotion: false,
  timerActive: false,
  timerDurationMinutes: 25,
  timerRemainingSeconds: 25 * 60,
  audioInitialized: false,
  phase: 'station',
  openEnded: false,
  stopRequested: false,
  stationIndex: 0,
};

export type StateListener = (state: CompartmentState) => void;
