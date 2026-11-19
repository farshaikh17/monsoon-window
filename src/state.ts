import { CompartmentState, StateListener, WindowState, LampState, TrainSpeed } from './types';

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

export function createStore(initialState: Partial<CompartmentState> = {}) {
  let state: CompartmentState = { ...defaultState, ...initialState };
  const listeners: Set<StateListener> = new Set();

  function notify() {
    for (const listener of listeners) {
      listener(state);
    }
  }

  return {
    getState(): CompartmentState {
      return state;
    },

    setState(patch: Partial<CompartmentState>) {
      state = { ...state, ...patch };
      notify();
    },

    cycleWindow() {
      const nextWindow: Record<WindowState, WindowState> = {
        closed: 'half',
        half: 'open',
        open: 'closed',
      };
      this.setState({ window: nextWindow[state.window] });
    },

    setWindow(window: WindowState) {
      this.setState({ window });
    },

    toggleLamp() {
      this.setState({ lamp: state.lamp === 'on' ? 'off' : 'on' });
    },

    setLamp(lamp: LampState) {
      this.setState({ lamp });
    },

    cycleSpeed() {
      const nextSpeed: Record<TrainSpeed, TrainSpeed> = {
        idle: 'cruising',
        cruising: 'express',
        express: 'idle',
      };
      this.setState({ speed: nextSpeed[state.speed] });
    },

    setSpeed(speed: TrainSpeed) {
      this.setState({ speed });
    },

    toggleMute() {
      this.setState({ muted: !state.muted });
    },

    setMuted(muted: boolean) {
      this.setState({ muted });
    },

    setVolume(volume: number) {
      const clamped = Math.max(0, Math.min(1, volume));
      this.setState({ volume: clamped });
    },

    toggleReducedMotion() {
      this.setState({ reducedMotion: !state.reducedMotion });
    },

    setReducedMotion(reducedMotion: boolean) {
      this.setState({ reducedMotion });
    },

    setAudioInitialized(audioInitialized: boolean) {
      this.setState({ audioInitialized });
    },

    setTimerDuration(minutes: number) {
      const clamped = Math.max(1, Math.min(120, minutes));
      this.setState({
        timerDurationMinutes: clamped,
        timerRemainingSeconds: clamped * 60,
        timerActive: false,
      });
    },

    setTimerActive(active: boolean) {
      this.setState({ timerActive: active });
    },

    decrementTimer() {
      if (state.timerRemainingSeconds > 0) {
        const nextRemaining = state.timerRemainingSeconds - 1;
        this.setState({
          timerRemainingSeconds: nextRemaining,
          timerActive: nextRemaining > 0,
        });
        return nextRemaining === 0;
      }
      return false;
    },

    resetTimer() {
      this.setState({
        timerRemainingSeconds: state.timerDurationMinutes * 60,
        timerActive: false,
      });
    },

    subscribe(listener: StateListener): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
