import { describe, it, expect } from 'vitest';
import { calculateWindowFilterCutoff, jointInterval, calculateLampHumGain } from '../src/audio/mapping';

describe('Audio Engine Math & Mapping', () => {
  it('maps window states to acoustic lowpass filter cutoff frequencies', () => {
    // Closed window should muffle rain and clatter (~600Hz)
    expect(calculateWindowFilterCutoff('closed')).toBe(650);
    // Half window allows moderate high frequencies (~3500Hz)
    expect(calculateWindowFilterCutoff('half')).toBe(3500);
    // Fully open window exposes full high-frequency downpour (~12000Hz)
    expect(calculateWindowFilterCutoff('open')).toBe(12000);
  });

  it('knocks over rail joints faster as the train speeds up, and not at all when halted', () => {
    expect(jointInterval(0)).toBe(Infinity);
    expect(jointInterval(25)).toBeLessThan(jointInterval(14));
    expect(jointInterval(13)).toBe(1);
  });

  it('calculates lamp hum gain correctly', () => {
    expect(calculateLampHumGain('off')).toBe(0);
    expect(calculateLampHumGain('on')).toBeGreaterThan(0);
    expect(calculateLampHumGain('on')).toBeLessThanOrEqual(0.15); // gentle interior warmth
  });
});
