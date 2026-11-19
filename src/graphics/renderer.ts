import { CompartmentState } from '../types';
import { createCompartmentSvg, updateCompartmentSvg } from './compartmentSvg';
import { LandscapeRenderer } from './landscapeCanvas';
import { RainRenderer } from './rainCanvas';

export interface RendererCallbacks {
  onWindowClick: () => void;
  onLampClick: () => void;
  onLandscapeClick: () => void;
}

export class SceneRenderer {
  private container: HTMLElement;
  private landscapeCanvas: HTMLCanvasElement;
  private rainCanvas: HTMLCanvasElement;
  private compartmentSvg: SVGElement;
  private landscapeRenderer: LandscapeRenderer;
  private rainRenderer: RainRenderer;
  private lastTime: number = 0;
  private animationFrameId: number | null = null;
  private currentState: CompartmentState;
  private callbacks: RendererCallbacks;

  constructor(container: HTMLElement, initialState: CompartmentState, callbacks: RendererCallbacks) {
    this.container = container;
    this.currentState = initialState;
    this.callbacks = callbacks;

    this.container.innerHTML = '';
    this.container.classList.add('monsoon-scene-container');

    // 1. Create Landscape Canvas (Back layer)
    this.landscapeCanvas = document.createElement('canvas');
    this.landscapeCanvas.classList.add('scene-layer', 'landscape-canvas');
    this.container.appendChild(this.landscapeCanvas);
    this.landscapeRenderer = new LandscapeRenderer(this.landscapeCanvas);

    // 2. Create Rain Canvas (Middle-back layer)
    this.rainCanvas = document.createElement('canvas');
    this.rainCanvas.classList.add('scene-layer', 'rain-canvas');
    this.container.appendChild(this.rainCanvas);
    this.rainRenderer = new RainRenderer(this.rainCanvas);

    // 3. Create Compartment SVG (Front layer with masked window cutout)
    this.compartmentSvg = createCompartmentSvg();
    this.compartmentSvg.classList.add('scene-layer', 'compartment-svg');
    this.container.appendChild(this.compartmentSvg);

    this.attachEventListeners();
    this.handleResize();
    window.addEventListener('resize', this.handleResize);

    updateCompartmentSvg(this.compartmentSvg, this.currentState);
    this.startLoop();
  }

  private handleResize = () => {
    const width = this.container.clientWidth || 1200;
    const height = this.container.clientHeight || 800;
    this.landscapeRenderer.resize(width, height);
    this.rainRenderer.resize(width, height);
  };

  private attachEventListeners() {
    // Window interaction
    const sash = this.compartmentSvg.querySelector('#window-sash');
    if (sash) {
      sash.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onWindowClick();
      });
    }

    // Lamp Cord interaction
    const lampCord = this.compartmentSvg.querySelector('#lamp-cord-group');
    if (lampCord) {
      lampCord.addEventListener('click', (e) => {
        e.stopPropagation();
        // Add a tactile pull animation bounce
        lampCord.classList.add('cord-pulled');
        setTimeout(() => lampCord.classList.remove('cord-pulled'), 300);
        this.callbacks.onLampClick();
      });
    }

    // Landscape interaction (clicking through the window opening or landscape canvas)
    this.landscapeCanvas.addEventListener('click', () => {
      this.callbacks.onLandscapeClick();
    });
  }

  public update(state: CompartmentState) {
    this.currentState = state;
    updateCompartmentSvg(this.compartmentSvg, state);
  }

  private startLoop() {
    this.lastTime = performance.now();
    const frame = (now: number) => {
      const delta = Math.min(0.1, (now - this.lastTime) / 1000);
      this.lastTime = now;

      this.landscapeRenderer.render(delta, this.currentState);
      this.rainRenderer.render(delta, this.currentState);

      this.animationFrameId = requestAnimationFrame(frame);
    };
    this.animationFrameId = requestAnimationFrame(frame);
  }

  public destroy() {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    window.removeEventListener('resize', this.handleResize);
  }
}
