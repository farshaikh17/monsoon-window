import { describe, it, expect } from 'vitest';
import { serializePreset, deserializePreset, createShareableUrl } from '../src/preset';
import { CompartmentState, defaultState } from '../src/types';

describe('Preset Engine', () => {
  it('serializes state to a clean URL hash string', () => {
    const customState: CompartmentState = {
      ...defaultState,
      window: 'open',
      lamp: 'on',
      speed: 'express',
      muted: true,
      volume: 0.8,
      reducedMotion: true,
      timerDurationMinutes: 45,
    };

    const hash = serializePreset(customState);
    expect(hash).toContain('w=open');
    expect(hash).toContain('l=on');
    expect(hash).toContain('s=express');
    expect(hash).toContain('m=1');
    expect(hash).toContain('v=80');
    expect(hash).toContain('rm=1');
    expect(hash).toContain('t=45');
  });

  it('deserializes a valid hash string into state patch', () => {
    const hash = '#w=half&l=on&s=idle&m=1&v=50&rm=1&t=30';
    const parsed = deserializePreset(hash);

    expect(parsed.window).toBe('half');
    expect(parsed.lamp).toBe('on');
    expect(parsed.speed).toBe('idle');
    expect(parsed.muted).toBe(true);
    expect(parsed.volume).toBe(0.5);
    expect(parsed.reducedMotion).toBe(true);
    expect(parsed.timerDurationMinutes).toBe(30);
  });

  it('handles empty or malformed hash gracefully by returning empty patch', () => {
    expect(deserializePreset('')).toEqual({});
    expect(deserializePreset('#')).toEqual({});
    expect(deserializePreset('#garbage=123&w=invalid')).toEqual({});
  });

  it('performs full round-trip serialization and deserialization cleanly', () => {
    const original: CompartmentState = {
      ...defaultState,
      time: 'night',
      window: 'open',
      lamp: 'on',
      speed: 'cruising',
      muted: false,
      volume: 0.9,
      reducedMotion: false,
      timerActive: false,
      timerDurationMinutes: 15,
      timerRemainingSeconds: 15 * 60,
      audioInitialized: false,
    };

    const hash = serializePreset(original);
    const restored = deserializePreset(hash);

    expect(restored.window).toBe(original.window);
    expect(restored.lamp).toBe(original.lamp);
    expect(restored.speed).toBe(original.speed);
    expect(restored.time).toBe('night');
    expect(restored.muted).toBe(original.muted);
    expect(restored.volume).toBeCloseTo(original.volume, 2);
    expect(restored.reducedMotion).toBe(original.reducedMotion);
    expect(restored.timerDurationMinutes).toBe(original.timerDurationMinutes);
  });

  it('keeps the look of older links that had no time of day', () => {
    expect(deserializePreset('#w=open&l=on&s=express').time).toBe('night');
    expect(deserializePreset('#w=half&l=off&s=cruising').time).toBe('dusk');
  });

  it('generates a full shareable URL with origin if window.location exists', () => {
    const url = createShareableUrl(defaultState, 'https://monsoon-window.dev/');
    expect(url.startsWith('https://monsoon-window.dev/#')).toBe(true);
    expect(url).toContain('w=closed');
  });
});
