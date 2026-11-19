import { createStore } from '../state';

export class StudyTimer {
  private store: ReturnType<typeof createStore>;
  private onComplete: () => void;
  private intervalId: ReturnType<typeof setInterval> | null = null;

  constructor(store: ReturnType<typeof createStore>, onComplete: () => void) {
    this.store = store;
    this.onComplete = onComplete;
  }

  public getFormattedTime(): string {
    const totalSecs = this.store.getState().timerRemainingSeconds;
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(mins)}:${pad(secs)}`;
  }

  public start() {
    if (this.intervalId !== null) return;
    this.store.setTimerActive(true);
    this.intervalId = setInterval(() => {
      const finished = this.store.decrementTimer();
      if (finished) {
        this.pause();
        this.onComplete();
      }
    }, 1000);
  }

  public pause() {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.store.setTimerActive(false);
  }

  public toggle() {
    if (this.store.getState().timerActive) {
      this.pause();
    } else {
      this.start();
    }
  }

  public reset() {
    this.pause();
    this.store.resetTimer();
  }

  public setDuration(minutes: number) {
    this.pause();
    this.store.setTimerDuration(minutes);
  }

  public destroy() {
    this.pause();
  }
}
