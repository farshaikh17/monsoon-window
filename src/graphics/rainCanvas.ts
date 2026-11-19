import { CompartmentState } from '../types';
import { RainParticle } from './renderer-math';

interface GlassDrop {
  x: number;
  y: number;
  radius: number;
  speed: number;
  trailLength: number;
}

export class RainRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private outdoorParticles: RainParticle[] = [];
  private glassDrops: GlassDrop[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to acquire 2D canvas context for Rain');
    }
    this.ctx = context;
    this.initDrops();
  }

  private initDrops() {
    // 120 outdoor driving rain streaks
    this.outdoorParticles = [];
    for (let i = 0; i < 140; i++) {
      this.outdoorParticles.push(
        new RainParticle(
          Math.random() * 1200,
          Math.random() * 800,
          -4 - Math.random() * 4,
          18 + Math.random() * 10
        )
      );
    }

    // 45 glass condensation drops
    this.glassDrops = [];
    for (let i = 0; i < 55; i++) {
      this.glassDrops.push({
        x: 290 + Math.random() * 620,
        y: 80 + Math.random() * 490,
        radius: Math.random() * 2.8 + 1.2,
        speed: Math.random() * 0.4 + 0.1,
        trailLength: Math.random() * 25 + 5,
      });
    }
  }

  public resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
  }

  public render(delta: number, state: CompartmentState) {
    const { width, height } = this.canvas;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, width, height);

    // 1. OUTDOOR DRIVING RAIN (Rendered across window opening)
    if (!state.reducedMotion) {
      const speedVx = state.speed === 'express' ? -12 : state.speed === 'cruising' ? -7 : -2;
      ctx.lineWidth = 1.6;

      for (const p of this.outdoorParticles) {
        p.vx = speedVx;
        p.update(delta, width, height);

        ctx.strokeStyle = `rgba(195, 218, 254, ${p.opacity * 0.7})`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 1.8, p.y + p.vy * 1.8);
        ctx.stroke();
      }
    }

    // 2. WATER DROPS RUNNING DOWN GLASS (Only visible on portions covered by window sash)
    if (state.window !== 'open') {
      const maxY = state.window === 'half' ? 320 : 570;

      for (const drop of this.glassDrops) {
        if (!state.reducedMotion) {
          drop.y += drop.speed * delta * 60;
          if (drop.y > maxY) {
            drop.y = 80;
            drop.x = 290 + Math.random() * 620;
          }
        }

        // Draw bead trail
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = drop.radius * 0.6;
        ctx.beginPath();
        ctx.moveTo(drop.x, Math.max(80, drop.y - drop.trailLength));
        ctx.lineTo(drop.x, drop.y);
        ctx.stroke();

        // Droplet teardrop head
        ctx.fillStyle = 'rgba(235, 245, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(drop.x, drop.y, drop.radius, 0, Math.PI * 2);
        ctx.fill();

        // Subtle specular highlight on droplet
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(drop.x - drop.radius * 0.3, drop.y - drop.radius * 0.3, drop.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
