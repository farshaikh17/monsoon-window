export type WindowState = 'closed' | 'half' | 'open';
export type LampState = 'off' | 'on';
export type TrainSpeed = 'idle' | 'cruising' | 'express';

export interface CompartmentState {
  window: WindowState;
  lamp: LampState;
  speed: TrainSpeed;
  muted: boolean;
  volume: number;
  reducedMotion: boolean;
  timerActive: boolean;
  timerDurationMinutes: number;
  timerRemainingSeconds: number;
  audioInitialized: boolean;
}

export const defaultState: CompartmentState = {
  window: 'closed',
  lamp: 'off',
  speed: 'cruising',
  muted: false,
  volume: 0.75,
  reducedMotion: false,
  timerActive: false,
  timerDurationMinutes: 25,
  timerRemainingSeconds: 25 * 60,
  audioInitialized: false,
};

export type StateListener = (state: CompartmentState) => void;
