import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { StudyTimer } from '../src/ui/timer';
import { createStore } from '../src/state';

describe('Study Timer Logic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('formats remaining seconds nicely as MM:SS', () => {
    const store = createStore({ timerDurationMinutes: 25, timerRemainingSeconds: 25 * 60 });
    const timer = new StudyTimer(store, () => {});

    expect(timer.getFormattedTime()).toBe('25:00');

    store.setState({ timerRemainingSeconds: 65 });
    expect(timer.getFormattedTime()).toBe('01:05');

    store.setState({ timerRemainingSeconds: 9 });
    expect(timer.getFormattedTime()).toBe('00:09');
  });

  it('starts countdown and triggers chime callback on completion', () => {
    const onComplete = vi.fn();
    const store = createStore({ timerDurationMinutes: 1, timerRemainingSeconds: 3 });
    const timer = new StudyTimer(store, onComplete);

    timer.start();
    expect(store.getState().timerActive).toBe(true);

    // Fast-forward 1 second
    vi.advanceTimersByTime(1000);
    expect(store.getState().timerRemainingSeconds).toBe(2);
    expect(onComplete).not.toHaveBeenCalled();

    // Fast-forward remaining 2 seconds
    vi.advanceTimersByTime(2000);
    expect(store.getState().timerRemainingSeconds).toBe(0);
    expect(store.getState().timerActive).toBe(false);
    expect(onComplete).toHaveBeenCalledTimes(1);

    timer.destroy();
  });

  it('keeps true time when a background tab delays its ticks', () => {
    const store = createStore({ timerDurationMinutes: 25, timerRemainingSeconds: 1500 });
    const timer = new StudyTimer(store, () => {});
    timer.start();
    vi.setSystemTime(Date.now() + 60_000); // a minute passes with no ticks
    vi.advanceTimersByTime(1000);
    expect(store.getState().timerRemainingSeconds).toBe(1439);
    timer.destroy();
  });

  it('can pause and reset the timer', () => {
    const onComplete = vi.fn();
    const store = createStore({ timerDurationMinutes: 10, timerRemainingSeconds: 600 });
    const timer = new StudyTimer(store, onComplete);

    timer.start();
    vi.advanceTimersByTime(2000);
    expect(store.getState().timerRemainingSeconds).toBe(598);

    timer.pause();
    expect(store.getState().timerActive).toBe(false);
    vi.advanceTimersByTime(3000);
    expect(store.getState().timerRemainingSeconds).toBe(598);

    timer.reset();
    expect(store.getState().timerRemainingSeconds).toBe(600);
    expect(store.getState().timerActive).toBe(false);

    timer.destroy();
  });
});
