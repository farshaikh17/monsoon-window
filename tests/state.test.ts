import { describe, it, expect, beforeEach } from 'vitest';
import { createStore, defaultState } from '../src/state';

describe('AppStateStore', () => {
  let store: ReturnType<typeof createStore>;

  beforeEach(() => {
    store = createStore();
  });

  it('initializes with expected default compartment state', () => {
    const state = store.getState();
    expect(state.window).toBe('closed');
    expect(state.lamp).toBe('off');
    expect(state.speed).toBe('cruising');
    expect(state.muted).toBe(false);
    expect(state.volume).toBe(0.75);
    expect(state.reducedMotion).toBe(false);
    expect(state.timerActive).toBe(false);
    expect(state.timerDurationMinutes).toBe(25);
    expect(state.timerRemainingSeconds).toBe(25 * 60);
    expect(state.audioInitialized).toBe(false);
  });

  it('cycles window states (closed -> half -> open -> closed)', () => {
    store.cycleWindow();
    expect(store.getState().window).toBe('half');
    store.cycleWindow();
    expect(store.getState().window).toBe('open');
    store.cycleWindow();
    expect(store.getState().window).toBe('closed');
  });

  it('toggles lamp state (off <-> on)', () => {
    store.toggleLamp();
    expect(store.getState().lamp).toBe('on');
    store.toggleLamp();
    expect(store.getState().lamp).toBe('off');
  });

  it('cycles landscape train speed (idle -> cruising -> express -> idle)', () => {
    store.setSpeed('idle');
    expect(store.getState().speed).toBe('idle');
    store.cycleSpeed();
    expect(store.getState().speed).toBe('cruising');
    store.cycleSpeed();
    expect(store.getState().speed).toBe('express');
    store.cycleSpeed();
    expect(store.getState().speed).toBe('idle');
  });

  it('toggles mute and clamps volume properly', () => {
    store.toggleMute();
    expect(store.getState().muted).toBe(true);
    store.toggleMute();
    expect(store.getState().muted).toBe(false);

    store.setVolume(1.5);
    expect(store.getState().volume).toBe(1.0);
    store.setVolume(-0.2);
    expect(store.getState().volume).toBe(0.0);
    store.setVolume(0.5);
    expect(store.getState().volume).toBe(0.5);
  });

  it('notifies subscribers on state mutations', () => {
    let callCount = 0;
    const unsubscribe = store.subscribe(() => {
      callCount++;
    });

    store.toggleLamp();
    store.cycleWindow();
    expect(callCount).toBe(2);

    unsubscribe();
    store.toggleLamp();
    expect(callCount).toBe(2);
  });
});
