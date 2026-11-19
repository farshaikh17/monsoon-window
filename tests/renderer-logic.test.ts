import { describe, it, expect } from 'vitest';
import { calculateParallaxSpeeds, calculateWindowSashOffset, RainParticle } from '../src/graphics/renderer-math';

describe('Renderer Math & Layer Logic', () => {
  it('calculates window sash vertical slide offset based on window state', () => {
    const totalHeight = 300;
    // Closed window covers the opening (0 offset)
    expect(calculateWindowSashOffset('closed', totalHeight)).toBe(0);
    // Half window slides sash up by half
    expect(calculateWindowSashOffset('half', totalHeight)).toBe(-totalHeight * 0.5);
    // Open window slides sash up completely
    expect(calculateWindowSashOffset('open', totalHeight)).toBe(-totalHeight * 0.95);
  });

  it('calculates parallax layer speeds according to train speed setting', () => {
    const idleSpeeds = calculateParallaxSpeeds('idle');
    expect(idleSpeeds.clouds).toBeCloseTo(0.1, 1);
    expect(idleSpeeds.distantTrees).toBe(0);
    expect(idleSpeeds.poles).toBe(0);

    const cruisingSpeeds = calculateParallaxSpeeds('cruising');
    expect(cruisingSpeeds.distantTrees).toBeGreaterThan(0.5);
    expect(cruisingSpeeds.poles).toBeGreaterThan(cruisingSpeeds.distantTrees);

    const expressSpeeds = calculateParallaxSpeeds('express');
    expect(expressSpeeds.poles).toBeGreaterThan(cruisingSpeeds.poles);
  });

  it('updates rain particle position and handles boundary reset', () => {
    // 1 frame delta = 1/60s
    const frameDelta = 1 / 60;
    const particle = new RainParticle(50, 100, 4, 12);
    particle.update(frameDelta, 500, 300);
    expect(particle.y).toBe(112);

    // Force particle past bottom boundary and check reset
    particle.y = 350;
    particle.update(frameDelta, 500, 300);
    expect(particle.y).toBeLessThanOrEqual(10); // reset to top
  });
});
