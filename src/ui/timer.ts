import type { Store } from '../state';

export function formatTime(totalSeconds: number): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(Math.floor(totalSeconds / 60))}:${pad(totalSeconds % 60)}`;
}

/**
 * Counts down against the wall clock, not by counting ticks: browsers slow
 * timers in background tabs, which is exactly where a focus timer lives.
 */
export class StudyTimer {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private endsAt = 0;

  constructor(private store: Store, private onComplete: () => void) {}

  public getFormattedTime(): string {
    return formatTime(this.store.getState().timerRemainingSeconds);
  }

  public start() {
    if (this.intervalId !== null) return;
    this.endsAt = Date.now() + this.store.getState().timerRemainingSeconds * 1000;
    this.store.setTimerActive(true);
    this.intervalId = setInterval(() => this.tick(), 1000);
  }

  private tick() {
    const remaining = Math.max(0, Math.round((this.endsAt - Date.now()) / 1000));
    if (remaining === this.store.getState().timerRemainingSeconds) return;
    this.store.setState({ timerRemainingSeconds: remaining });
    if (remaining === 0) {
      this.pause();
      this.onComplete();
    }
  }

  public pause() {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.store.setTimerActive(false);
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
