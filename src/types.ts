import type { TrainId } from './journey/trains';
export type WindowState = 'closed' | 'half' | 'open';
export type LampState = 'off' | 'on';
export type TrainSpeed = 'idle' | 'cruising' | 'express';
export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';
/** What the sky is doing. `bright` is sun on lying snow. Which of these a railway offers is in ROUTES. */
export type RainLevel = 'easing' | 'steady' | 'downpour' | 'clear' | 'fog' | 'snow' | 'bright' | 'dust';
export const WEATHERS: RainLevel[] = ['easing', 'steady', 'downpour', 'clear', 'fog', 'snow', 'bright', 'dust'];
/** Balance between the parts of the sound, each 0 to 1. */
export interface Mix { rain: number; train: number; music: number; voice: number }
/** station: standing at a platform. riding: under way. arriving: slowing into the next station. */
export type RidePhase = 'station' | 'riding' | 'arriving';

export interface CompartmentState {
  window: WindowState;
  lamp: LampState;
  speed: TrainSpeed;
  time: TimeOfDay;
  rain: RainLevel;
  radio: boolean;
  mix: Mix;
  /** What this ride is for. Printed on the ticket; never put in a link. */
  task: string;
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
  /** Seconds left of the break at the platform; 0 when there is none. */
  haltSeconds: number;
  /** Rides still to come on a through ticket, counting this one. */
  legs: number;
  /** The light outside follows the passenger's own clock. */
  byClock: boolean;
  /** Seconds until a train shared with someone leaves; 0 when there is none. */
  departsIn: number;
  /** The train the passenger chose; empty follows the journey. */
  train: TrainId | '';
  /** Only the window: no controls, no horns, nobody calling. */
  zen: boolean;
}

export const defaultState: CompartmentState = {
  window: 'closed',
  lamp: 'off',
  speed: 'cruising',
  time: 'day',
  rain: 'steady',
  radio: false,
  mix: { rain: 0.8, train: 0.7, music: 0.6, voice: 0.7 },
  task: '',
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
  haltSeconds: 0,
  legs: 1,
  byClock: false,
  departsIn: 0,
  train: '',
  zen: false,
};

export type StateListener = (state: CompartmentState) => void;
