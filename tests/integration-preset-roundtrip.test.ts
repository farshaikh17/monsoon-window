import { describe, it, expect } from 'vitest';
import { serializePreset, deserializePreset } from '../src/preset';
import { CompartmentState, defaultState, WindowState, TrainSpeed, LampState } from '../src/types';

describe('QA Integration: Preset Round-Trip Robustness & Boundary Matrix', () => {
  const windowStates: WindowState[] = ['closed', 'half', 'open'];
  const lampStates: LampState[] = ['off', 'on'];
  const speeds: TrainSpeed[] = ['idle', 'cruising', 'express'];
  const volumes = [0.0, 0.5, 1.0];
  const timerDurations = [15, 25, 45, 60];

  it('preserves all permutations across the matrix of visual and audio states', () => {
    for (const w of windowStates) {
      for (const l of lampStates) {
        for (const s of speeds) {
          for (const v of volumes) {
            for (const t of timerDurations) {
              const original: CompartmentState = {
                ...defaultState,
                window: w,
                lamp: l,
                speed: s,
                volume: v,
                muted: v === 0,
                reducedMotion: s === 'idle',
                timerDurationMinutes: t,
              };

              const serialized = serializePreset(original);
              const deserialized = deserializePreset(serialized);

              expect(deserialized.window).toBe(w);
              expect(deserialized.lamp).toBe(l);
              expect(deserialized.speed).toBe(s);
              expect(deserialized.volume).toBeCloseTo(v, 2);
              expect(deserialized.muted).toBe(v === 0);
              expect(deserialized.reducedMotion).toBe(s === 'idle');
              expect(deserialized.timerDurationMinutes).toBe(t);
            }
          }
        }
      }
    }
  });

  it('safely handles corrupted, extreme or injected hash parameters without crashing', () => {
    // Negative numbers, malicious strings, oversized values
    const malicious = '#w=hacked&l=<script>&s=supersonic&v=-999&t=999999&rm=yes';
    const parsed = deserializePreset(malicious);

    // Should ignore invalid values and not set corrupted fields
    expect(parsed.window).toBeUndefined();
    expect(parsed.lamp).toBeUndefined();
    expect(parsed.speed).toBeUndefined();
    expect(parsed.volume).toBeUndefined();
    expect(parsed.reducedMotion).toBeUndefined();
    expect(parsed.timerDurationMinutes).toBeUndefined();
  });

  it('correctly clamps timer minutes within 1-120 range', () => {
    const validHigh = deserializePreset('#t=120');
    expect(validHigh.timerDurationMinutes).toBe(120);

    const validLow = deserializePreset('#t=1');
    expect(validLow.timerDurationMinutes).toBe(1);

    const invalidTooHigh = deserializePreset('#t=121');
    expect(invalidTooHigh.timerDurationMinutes).toBeUndefined();

    const invalidZero = deserializePreset('#t=0');
    expect(invalidZero.timerDurationMinutes).toBeUndefined();
  });
});
