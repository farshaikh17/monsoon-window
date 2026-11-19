import { describe, it, expect } from 'vitest';
import { calculateWindowFilterCutoff, getTrackRhythmBpm, calculateLampHumGain } from '../src/audio/engine';

describe('Audio Engine Math & Mapping', () => {
  it('maps window states to acoustic lowpass filter cutoff frequencies', () => {
    // Closed window should muffle rain and clatter (~600Hz)
    expect(calculateWindowFilterCutoff('closed')).toBe(650);
    // Half window allows moderate high frequencies (~3500Hz)
    expect(calculateWindowFilterCutoff('half')).toBe(3500);
    // Fully open window exposes full high-frequency downpour (~12000Hz)
    expect(calculateWindowFilterCutoff('open')).toBe(12000);
  });

  it('maps train speed to rhythm BPM', () => {
    expect(getTrackRhythmBpm('idle')).toBe(0);
    expect(getTrackRhythmBpm('cruising')).toBe(75);
    expect(getTrackRhythmBpm('express')).toBe(120);
  });

  it('calculates lamp hum gain correctly', () => {
    expect(calculateLampHumGain('off')).toBe(0);
    expect(calculateLampHumGain('on')).toBeGreaterThan(0);
    expect(calculateLampHumGain('on')).toBeLessThanOrEqual(0.15); // gentle interior warmth
  });
});
