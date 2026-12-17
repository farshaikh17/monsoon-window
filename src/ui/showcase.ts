import { createStore } from '../state';
import { createShareableUrl } from '../preset';
import { showToast } from './toast';

export interface ShowcaseCallbacks {
  onStartAudio: () => Promise<void>;
  onPullCordClick: () => void;
  onClose: () => void;
}

export class ShowcaseManager {
  private store: ReturnType<typeof createStore>;
  private callbacks: ShowcaseCallbacks;
  private panel: HTMLElement | null = null;
  private tourTimers: number[] = [];
  private isTourRunning = false;

  constructor(store: ReturnType<typeof createStore>, callbacks: ShowcaseCallbacks) {
    this.store = store;
    this.callbacks = callbacks;
  }

  public isOpen(): boolean {
    return this.panel !== null;
  }

  public open() {
    if (this.panel) return;

    const panel = document.createElement('aside');
    panel.id = 'showcase-panel';
    panel.className = 'showcase-panel';
    panel.setAttribute('aria-label', 'Monsoon Window Live Showcase');

    panel.innerHTML = `
      <div class="showcase-header">
        <div>
          <span class="showcase-eyebrow">LIVE PRODUCT SHOWCASE</span>
          <h2 class="showcase-title">Monsoon Window · Berth 37</h2>
        </div>
        <button id="showcase-close-btn" class="showcase-close-btn" aria-label="Close showcase panel">✕</button>
      </div>

      <p class="showcase-pitch">
        An interactive Indian railway compartment where <strong>the room is the interface</strong>.
        Zero MP3 files, zero video loops, 16 kB total—everything is synthesized live in your browser.
      </p>

      <div class="showcase-section">
        <div class="showcase-section-label">1. LIVE INTERACTIVE DEMO</div>
        <div class="showcase-demo-grid">
          <button id="sc-demo-window" class="showcase-demo-btn">
            <span class="sc-icon">🪟</span>
            <span>
              <strong>Slide Window</strong>
              <small>650 Hz muffled ➔ 12 kHz open rain</small>
            </span>
          </button>
          <button id="sc-demo-lamp" class="showcase-demo-btn">
            <span class="sc-icon">💡</span>
            <span>
              <strong>Pull Lamp Cord</strong>
              <small>Dusk ➔ Midnight 2200K glow</small>
            </span>
          </button>
          <button id="sc-demo-speed" class="showcase-demo-btn">
            <span class="sc-icon">🚂</span>
            <span>
              <strong>Shift Train Speed</strong>
              <small>Idle / Cruising / Express clatter</small>
            </span>
          </button>
          <button id="sc-demo-share" class="showcase-demo-btn">
            <span class="sc-icon">🔗</span>
            <span>
              <strong>Share URL Preset</strong>
              <small>Serverless state in link hash</small>
            </span>
          </button>
        </div>
      </div>

      <div class="showcase-section">
        <div class="showcase-section-label">2. INSTANT VIBE PRESETS</div>
        <div class="showcase-vibes">
          <button class="vibe-chip" data-vibe="midnight">🌧️ Midnight Express</button>
          <button class="vibe-chip" data-vibe="twilight">🌆 Twilight Chai</button>
          <button class="vibe-chip" data-vibe="study">🕯️ Quiet Station Study</button>
        </div>
      </div>

      <div class="showcase-footer">
        <button id="sc-auto-tour-btn" class="showcase-primary-btn">
          ▶ Run 12s Auto-Tour
        </button>
        <button id="sc-zen-btn" class="showcase-secondary-btn" title="Hide UI (F)">
          ⛶ Fullscreen View
        </button>
      </div>
    `;

    document.body.appendChild(panel);
    this.panel = panel;

    this.bindEvents(panel);
  }

  public close() {
    this.stopTour();
    if (this.panel) {
      this.panel.remove();
      this.panel = null;
      this.callbacks.onClose();
    }
  }

  public toggle() {
    if (this.isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  private async ensureAudio() {
    if (!this.store.getState().audioInitialized) {
      await this.callbacks.onStartAudio();
    }
  }

  private bindEvents(panel: HTMLElement) {
    panel.querySelector('#showcase-close-btn')?.addEventListener('click', () => {
      this.close();
    });

    panel.querySelector('#sc-demo-window')?.addEventListener('click', async () => {
      await this.ensureAudio();
      this.store.cycleWindow();
      showToast(`🪟 Window: ${this.store.getState().window.toUpperCase()}`);
    });

    panel.querySelector('#sc-demo-lamp')?.addEventListener('click', async () => {
      await this.ensureAudio();
      this.callbacks.onPullCordClick();
      this.store.toggleLamp();
      showToast(`💡 Lamp: ${this.store.getState().lamp.toUpperCase()}`);
    });

    panel.querySelector('#sc-demo-speed')?.addEventListener('click', async () => {
      await this.ensureAudio();
      this.store.cycleSpeed();
      showToast(`🚂 Speed: ${this.store.getState().speed.toUpperCase()}`);
    });

    panel.querySelector('#sc-demo-share')?.addEventListener('click', async () => {
      const url = createShareableUrl(this.store.getState());
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
          showToast('📋 Live preset link copied! Send it to anyone.');
        } else {
          prompt('Copy preset link:', url);
        }
      } catch {
        prompt('Copy preset link:', url);
      }
    });

    panel.querySelectorAll('.vibe-chip').forEach((chip) => {
      chip.addEventListener('click', async (e) => {
        await this.ensureAudio();
        const vibe = (e.currentTarget as HTMLElement).getAttribute('data-vibe');
        if (vibe === 'midnight') {
          this.store.setState({ window: 'open', lamp: 'on', speed: 'express', reducedMotion: false });
          showToast('🌧️ Loaded: Midnight Express');
        } else if (vibe === 'twilight') {
          this.store.setState({ window: 'half', lamp: 'off', speed: 'cruising', reducedMotion: false });
          showToast('🌆 Loaded: Twilight Chai');
        } else if (vibe === 'study') {
          this.store.setState({ window: 'closed', lamp: 'on', speed: 'idle', reducedMotion: false });
          showToast('🕯️ Loaded: Quiet Station Study');
        }
      });
    });

    panel.querySelector('#sc-auto-tour-btn')?.addEventListener('click', async () => {
      await this.ensureAudio();
      if (this.isTourRunning) {
        this.stopTour();
        showToast('⏹️ Auto-Tour stopped');
      } else {
        this.runAutoTour();
      }
    });

    panel.querySelector('#sc-zen-btn')?.addEventListener('click', () => {
      document.body.classList.toggle('zen-mode');
      const isZen = document.body.classList.contains('zen-mode');
      showToast(isZen ? '⛶ Zen Mode ON (Press F or Esc to restore UI)' : 'UI Restored');
    });
  }

  private runAutoTour() {
    this.stopTour();
    this.isTourRunning = true;
    const btn = this.panel?.querySelector('#sc-auto-tour-btn');
    if (btn) btn.textContent = '⏹ Stop Auto-Tour';

    // Step 1: Twilight closed
    this.store.setState({ window: 'closed', lamp: 'off', speed: 'cruising', reducedMotion: false });
    showToast('🎬 Tour 1/4: Cozy closed window at dusk');

    this.tourTimers.push(
      window.setTimeout(() => {
        this.store.setWindow('open');
        showToast('🎬 Tour 2/4: Window open — crisp monsoon downpour');
      }, 3000)
    );

    this.tourTimers.push(
      window.setTimeout(() => {
        this.callbacks.onPullCordClick();
        this.store.setLamp('on');
        showToast('🎬 Tour 3/4: Lamp ON — twilight shifts to midnight');
      }, 6500)
    );

    this.tourTimers.push(
      window.setTimeout(() => {
        this.store.setSpeed('express');
        showToast('🎬 Tour 4/4: Express speed — faster tracks & rain');
      }, 9500)
    );

    this.tourTimers.push(
      window.setTimeout(() => {
        this.stopTour();
        showToast('✨ Tour complete! Try clicking any object or Share Atmosphere.');
      }, 12500)
    );
  }

  private stopTour() {
    this.isTourRunning = false;
    for (const id of this.tourTimers) {
      clearTimeout(id);
    }
    this.tourTimers = [];
    const btn = this.panel?.querySelector('#sc-auto-tour-btn');
    if (btn) btn.textContent = '▶ Run 12s Auto-Tour';
  }
}
