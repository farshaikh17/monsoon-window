import { WindowState, TrainSpeed } from '../types';

export function calculateWindowSashOffset(windowState: WindowState, totalHeight: number): number {
  switch (windowState) {
    case 'closed':
      return 0;
    case 'half':
      return -totalHeight * 0.5;
    case 'open':
      return -totalHeight * 0.95;
  }
}

export interface ParallaxSpeeds {
  sky: number;
  clouds: number;
  distantTrees: number;
  nearTrees: number;
  poles: number;
}

export function calculateParallaxSpeeds(speed: TrainSpeed): ParallaxSpeeds {
  switch (speed) {
    case 'idle':
      return {
        sky: 0,
        clouds: 0.1,
        distantTrees: 0,
        nearTrees: 0,
        poles: 0,
      };
    case 'cruising':
      return {
        sky: 0.05,
        clouds: 0.3,
        distantTrees: 1.2,
        nearTrees: 3.5,
        poles: 6.5,
      };
    case 'express':
      return {
        sky: 0.1,
        clouds: 0.6,
        distantTrees: 2.8,
        nearTrees: 7.5,
        poles: 14.0,
      };
  }
}

export class RainParticle {
  public x: number;
  public y: number;
  public vx: number;
  public vy: number;
  public length: number;
  public opacity: number;

  constructor(x: number, y: number, vx: number = -2, vy: number = 14) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.length = Math.random() * 15 + 10;
    this.opacity = Math.random() * 0.4 + 0.3;
  }

  public update(delta: number, boundsWidth: number, boundsHeight: number) {
    this.x += this.vx * delta * 60;
    this.y += this.vy * delta * 60;

    if (this.y > boundsHeight) {
      this.y = -this.length;
      this.x = Math.random() * boundsWidth + 100;
      this.length = Math.random() * 15 + 10;
      this.opacity = Math.random() * 0.4 + 0.3;
    }

    if (this.x < 0) {
      this.x = boundsWidth;
    }
  }
}
