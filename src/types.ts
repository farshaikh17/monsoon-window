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

export type StateListener = (state: CompartmentState) => void;
