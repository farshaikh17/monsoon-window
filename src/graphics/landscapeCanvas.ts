import { CompartmentState } from '../types';
import { calculateParallaxSpeeds } from './renderer-math';

export class LandscapeRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cloudOffset: number = 0;
  private hillOffset: number = 0;
  private fieldOffset: number = 0;
  private nearOffset: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to acquire 2D canvas context for Landscape');
    }
    this.ctx = context;
  }

  public resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
  }

  public render(delta: number, state: CompartmentState) {
    const { width, height } = this.canvas;
    const ctx = this.ctx;

    // Speeds
    const speeds = state.reducedMotion
      ? { sky: 0, clouds: 0, distantTrees: 0, nearTrees: 0, poles: 0 }
      : calculateParallaxSpeeds(state.speed);

    // Advance parallax offsets
    const speedMultiplier = delta * 60;
    this.cloudOffset = (this.cloudOffset + speeds.clouds * speedMultiplier) % width;
    this.hillOffset = (this.hillOffset + speeds.distantTrees * speedMultiplier) % width;
    this.fieldOffset = (this.fieldOffset + speeds.nearTrees * speedMultiplier) % width;
    this.nearOffset = (this.nearOffset + speeds.poles * speedMultiplier) % width;

    // 1. SKY GRADIENT (Dusk vs Night based on Lamp State)
    const isNight = state.lamp === 'on';
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (isNight) {
      // Deep rainy midnight
      skyGrad.addColorStop(0, '#0d131f');
      skyGrad.addColorStop(0.45, '#121b2d');
      skyGrad.addColorStop(1, '#1e293b');
    } else {
      // Monsoon Twilight Dusk (steel blue, charcoal, subdued violet twilight)
      skyGrad.addColorStop(0, '#1a2233');
      skyGrad.addColorStop(0.45, '#2e3a52');
      skyGrad.addColorStop(0.8, '#443d52');
      skyGrad.addColorStop(1, '#61484b');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. MONSOON CLOUD LAYERS (Soft rolling billows)
    ctx.fillStyle = isNight ? 'rgba(8, 12, 20, 0.55)' : 'rgba(25, 33, 49, 0.45)';
    this.drawCloudLayer(ctx, width, height * 0.4, this.cloudOffset * 0.5, 90);
    this.drawCloudLayer(ctx, width, height * 0.5, this.cloudOffset, 65);

    // 3. DISTANT HILLS & HORIZON
    ctx.fillStyle = isNight ? '#0b131f' : '#1f2838';
    this.drawHills(ctx, width, height * 0.58, this.hillOffset * 0.3, 50);

    // 4. MIDDLE GROUND: Lush Paddy Fields, Palm Silhouettes, and Village Huts
    // Paddy field water / horizon
    const fieldGrad = ctx.createLinearGradient(0, height * 0.55, 0, height);
    if (isNight) {
      fieldGrad.addColorStop(0, '#08171a');
      fieldGrad.addColorStop(0.5, '#0b2024');
      fieldGrad.addColorStop(1, '#051214');
    } else {
      fieldGrad.addColorStop(0, '#1b3b2b');
      fieldGrad.addColorStop(0.5, '#275239');
      fieldGrad.addColorStop(1, '#163323');
    }
    ctx.fillStyle = fieldGrad;
    ctx.fillRect(0, height * 0.55, width, height * 0.45);

    // Distant Palms and Trees
    this.drawPalms(ctx, width, height * 0.56, this.fieldOffset, isNight);

    // Distant Village Lantern flickers
    this.drawVillageLights(ctx, width, height * 0.58, this.fieldOffset);

    // 5. NEAR GROUND: Trackside Embankment, Telegraph Poles & Wire
    this.drawTracksideEmbankment(ctx, width, height);
    this.drawTelegraphPoles(ctx, width, height, this.nearOffset);
  }

  private drawCloudLayer(ctx: CanvasRenderingContext2D, width: number, yBase: number, offset: number, radius: number) {
    ctx.beginPath();
    const count = Math.ceil(width / (radius * 1.6)) + 2;
    for (let i = -1; i < count; i++) {
      const x = ((i * radius * 1.6 - offset) % (width + radius * 3)) - radius;
      const y = yBase + Math.sin(i * 1.2) * 15;
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  private drawHills(ctx: CanvasRenderingContext2D, width: number, yBase: number, offset: number, amp: number) {
    ctx.beginPath();
    ctx.moveTo(0, this.canvas.height);
    const step = 40;
    for (let x = 0; x <= width + step; x += step) {
      const wave = Math.sin((x + offset) * 0.003) * amp + Math.cos((x + offset) * 0.007) * (amp * 0.5);
      ctx.lineTo(x, yBase + wave);
    }
    ctx.lineTo(width, this.canvas.height);
    ctx.closePath();
    ctx.fill();
  }

  private drawPalms(ctx: CanvasRenderingContext2D, width: number, yBase: number, offset: number, isNight: boolean) {
    ctx.fillStyle = isNight ? '#050c12' : '#0e1e17';
    const interval = 220;
    const count = Math.ceil(width / interval) + 2;

    for (let i = -1; i < count; i++) {
      const x = ((i * interval - offset) % (width + interval * 2)) - interval * 0.5;
      const trunkHeight = 65 + (i % 3) * 15;
      const yTop = yBase - trunkHeight;

      // Curved Palm Trunk
      ctx.beginPath();
      ctx.moveTo(x - 3, yBase);
      ctx.quadraticCurveTo(x + 10, yBase - trunkHeight * 0.5, x + 8, yTop);
      ctx.lineTo(x + 12, yTop);
      ctx.quadraticCurveTo(x + 14, yBase - trunkHeight * 0.5, x + 3, yBase);
      ctx.fill();

      // Palm Fronds / Leaves
      for (let f = 0; f < 6; f++) {
        const angle = (f / 6) * Math.PI * 1.8 - Math.PI * 0.9;
        ctx.beginPath();
        ctx.moveTo(x + 10, yTop);
        const frondX = x + 10 + Math.cos(angle) * 35;
        const frondY = yTop + Math.sin(angle) * 20 + 8;
        ctx.quadraticCurveTo(x + 10 + Math.cos(angle) * 22, yTop - 10, frondX, frondY);
        ctx.lineWidth = 3;
        ctx.strokeStyle = ctx.fillStyle;
        ctx.stroke();
      }
    }
  }

  private drawVillageLights(ctx: CanvasRenderingContext2D, width: number, yBase: number, offset: number) {
    const interval = 480;
    const count = Math.ceil(width / interval) + 2;

    for (let i = -1; i < count; i++) {
      const x = ((i * interval - offset * 0.6) % (width + interval * 2)) - interval * 0.5;
      const y = yBase - 8;

      // Tiny warm kerosene lantern flicker
      const flicker = 0.6 + Math.sin(Date.now() * 0.005 + i * 17) * 0.35;
      ctx.fillStyle = `rgba(255, 179, 71, ${flicker})`;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();

      // Soft light halo
      ctx.fillStyle = `rgba(255, 153, 51, ${flicker * 0.25})`;
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawTracksideEmbankment(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.fillStyle = '#111822';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.88);
    ctx.lineTo(width, height * 0.86);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
  }

  private drawTelegraphPoles(ctx: CanvasRenderingContext2D, width: number, height: number, offset: number) {
    const interval = 380;
    const count = Math.ceil(width / interval) + 2;

    ctx.strokeStyle = '#05070a';
    ctx.lineWidth = 6;

    for (let i = -1; i < count; i++) {
      const x = ((i * interval - offset) % (width + interval * 2)) - interval * 0.5;
      const poleBaseY = height * 0.95;
      const poleTopY = height * 0.42;

      // Main heavy wooden telegraph pole
      ctx.beginPath();
      ctx.moveTo(x, poleBaseY);
      ctx.lineTo(x, poleTopY);
      ctx.stroke();

      // Crossarms with ceramic insulators
      ctx.lineWidth = 3.5;
      const armWidth = 45;
      [poleTopY + 10, poleTopY + 35].forEach((armY) => {
        ctx.beginPath();
        ctx.moveTo(x - armWidth, armY);
        ctx.lineTo(x + armWidth, armY);
        ctx.stroke();

        // Insulators (white porcelain dots)
        ctx.fillStyle = '#cbd5e1';
        [-armWidth * 0.8, 0, armWidth * 0.8].forEach((insX) => {
          ctx.beginPath();
          ctx.arc(x + insX, armY - 3, 2.5, 0, Math.PI * 2);
          ctx.fill();
        });
      });

      // Drooping Telegraph Wires between poles
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(10, 15, 20, 0.7)';
      const nextX = x + interval;
      [poleTopY + 10, poleTopY + 35].forEach((armY) => {
        ctx.beginPath();
        ctx.moveTo(x + armWidth * 0.8, armY);
        ctx.quadraticCurveTo(x + interval * 0.5, armY + 28, nextX - armWidth * 0.8, armY);
        ctx.stroke();
      });
      ctx.strokeStyle = '#05070a';
      ctx.lineWidth = 6;
    }
  }
}
