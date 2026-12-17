import { createStore } from '../state';
import { StudyTimer } from './timer';
import { createShareableUrl } from '../preset';
import { showToast } from './toast';
import { ShowcaseManager } from './showcase';

export interface ControlsCallbacks {
  onStartAudio: () => Promise<void>;
  onPullCordClick: () => void;
}

export class ControlsManager {
  private store: ReturnType<typeof createStore>;
  private timer: StudyTimer;
  private callbacks: ControlsCallbacks;
  private showcase: ShowcaseManager;

  constructor(
    store: ReturnType<typeof createStore>,
    timer: StudyTimer,
    callbacks: ControlsCallbacks
  ) {
    this.store = store;
    this.timer = timer;
    this.callbacks = callbacks;
    this.showcase = new ShowcaseManager(store, {
      onStartAudio: callbacks.onStartAudio,
      onPullCordClick: callbacks.onPullCordClick,
      onClose: () => {},
    });

    this.mountOverlay();
    this.mountTopBar();
    this.mountControlsBar();
    this.mountKeyboardShortcuts();
    this.subscribeToStore();

    // Auto-open Showcase panel if URL has ?mode=showcase
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mode') === 'showcase') {
      const overlay = document.getElementById('boarding-overlay');
      overlay?.remove();
      this.showcase.open();
    }
  }

  private mountOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'boarding-overlay';
    overlay.className = 'boarding-overlay';

    overlay.innerHTML = `
      <div class="boarding-card">
        <div class="ticket-header">
          <span class="rail-logo">🚂 IRCTC · INDIAN RAILWAYS</span>
          <span class="class-badge">MONSOON SLEEPER</span>
        </div>
        <h1 class="journey-title">Monsoon Window</h1>
        <p class="journey-subtitle">A cozy soundscape and illustrated railway compartment rolling through the twilight rain.</p>
        
        <div class="journey-details">
          <div class="detail-row">
            <span class="detail-label">ROUTE:</span>
            <span class="detail-val">Konkan Coast Express (Goa ➔ Mumbai)</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">BERTH:</span>
            <span class="detail-val">37 (Lower Berth by the Window)</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">WEATHER:</span>
            <span class="detail-val">Steady Rain · 24°C · Twilight</span>
          </div>
        </div>

        <button id="board-btn" class="board-action-btn" aria-label="Tap to board and start ambient soundscape">
          <span class="btn-icon">🌧️</span>
          <span class="btn-text">Step Inside (Enable Audio)</span>
        </button>

        <button id="board-showcase-btn" class="board-secondary-btn" aria-label="Open live product showcase and guided tour">
          ✨ Open Show-Off / Demo Mode
        </button>

        <p class="audio-notice">Audio starts on tap per browser autoplay policy. Use headphones for best immersion.</p>
      </div>
    `;

    document.body.appendChild(overlay);

    const boardBtn = overlay.querySelector('#board-btn');
    if (boardBtn) {
      boardBtn.addEventListener('click', async () => {
        await this.callbacks.onStartAudio();
        overlay.classList.add('fade-out');
        setTimeout(() => overlay.remove(), 600);
        showToast('🚂 Welcome aboard berth 37. Enjoy the journey.');
      });
    }

    const boardShowcaseBtn = overlay.querySelector('#board-showcase-btn');
    if (boardShowcaseBtn) {
      boardShowcaseBtn.addEventListener('click', async () => {
        await this.callbacks.onStartAudio();
        overlay.classList.add('fade-out');
        setTimeout(() => overlay.remove(), 600);
        this.showcase.open();
        showToast('✨ Showcase Mode active — click any feature or run the 12s Auto-Tour!');
      });
    }
  }

  private mountTopBar() {
    const topBar = document.createElement('header');
    topBar.className = 'monsoon-topbar';
    topBar.innerHTML = `
      <div class="brand-group">
        <span class="train-badge">IR · MONSOON WINDOW</span>
        <span id="speed-indicator" class="status-pill speed-pill">⚡ Cruising</span>
      </div>

      <div class="timer-widget" id="timer-widget">
        <button id="timer-toggle-btn" class="timer-display-btn" aria-label="Toggle focus study timer">
          <span class="timer-icon">⏳</span>
          <span id="timer-text" class="timer-digits">25:00</span>
        </button>
        <div class="timer-presets">
          <button class="timer-quick-btn" data-min="15">15m</button>
          <button class="timer-quick-btn active" data-min="25">25m</button>
          <button class="timer-quick-btn" data-min="45">45m</button>
          <button id="timer-reset-btn" class="timer-quick-btn" title="Reset timer">↺</button>
        </div>
      </div>

      <div class="top-actions">
        <button id="showcase-toggle-btn" class="action-pill-btn" aria-label="Toggle live product showcase and guided tour">
          ✨ Showcase
        </button>
        <button id="share-preset-btn" class="action-pill-btn" aria-label="Share current atmosphere settings link">
          🔗 Share Atmosphere
        </button>
        <button id="help-btn" class="action-pill-btn icon-only" title="Keyboard shortcuts & info" aria-label="Help and shortcuts">
          ?
        </button>
      </div>
    `;

    document.body.appendChild(topBar);

    // Event listeners
    const timerToggle = topBar.querySelector('#timer-toggle-btn');
    timerToggle?.addEventListener('click', () => {
      this.timer.toggle();
      const active = this.store.getState().timerActive;
      showToast(active ? '⏳ Focus timer started' : '⏸️ Focus timer paused');
    });

    const timerReset = topBar.querySelector('#timer-reset-btn');
    timerReset?.addEventListener('click', () => {
      this.timer.reset();
      this.updateTimerDisplay();
      showToast('↺ Timer reset');
    });

    const quickBtns = topBar.querySelectorAll('.timer-quick-btn[data-min]');
    quickBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLButtonElement;
        const mins = parseInt(target.getAttribute('data-min') || '25', 10);
        quickBtns.forEach((b) => b.classList.remove('active'));
        target.classList.add('active');
        this.timer.setDuration(mins);
        this.updateTimerDisplay();
        showToast(`⏱️ Timer set to ${mins} minutes`);
      });
    });

    const shareBtn = topBar.querySelector('#share-preset-btn');
    shareBtn?.addEventListener('click', async () => {
      const url = createShareableUrl(this.store.getState());
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
          showToast('📋 Atmosphere preset copied to clipboard!');
        } else {
          prompt('Copy atmosphere preset link:', url);
        }
      } catch {
        prompt('Copy atmosphere preset link:', url);
      }
    });

    const showcaseBtn = topBar.querySelector('#showcase-toggle-btn');
    showcaseBtn?.addEventListener('click', () => {
      this.showcase.toggle();
    });

    const helpBtn = topBar.querySelector('#help-btn');
    helpBtn?.addEventListener('click', () => {
      this.showHelpModal();
    });
  }

  private mountControlsBar() {
    const bottomBar = document.createElement('nav');
    bottomBar.className = 'monsoon-controls-bar';
    bottomBar.setAttribute('aria-label', 'Compartment controls');

    bottomBar.innerHTML = `
      <div class="control-cluster">
        <button id="btn-ctrl-window" class="control-btn" title="Toggle Window (W)" aria-label="Toggle window position">
          <span class="control-icon">🪟</span>
          <span class="control-label">Window: <strong id="lbl-window">Closed</strong></span>
        </button>

        <button id="btn-ctrl-lamp" class="control-btn" title="Toggle Berth Lamp (L)" aria-label="Toggle berth lamp">
          <span class="control-icon">💡</span>
          <span class="control-label">Lamp: <strong id="lbl-lamp">Off</strong></span>
        </button>

        <button id="btn-ctrl-speed" class="control-btn" title="Change Landscape Speed (S)" aria-label="Cycle train speed">
          <span class="control-icon">🚂</span>
          <span class="control-label">Speed: <strong id="lbl-speed">Cruising</strong></span>
        </button>
      </div>

      <div class="audio-cluster">
        <button id="btn-ctrl-mute" class="control-btn icon-btn" title="Mute/Unmute (M)" aria-label="Mute or unmute audio">
          <span id="mute-icon" class="control-icon">🔊</span>
        </button>

        <label class="volume-slider-container" title="Master Volume">
          <span class="sr-only">Master volume</span>
          <input type="range" id="volume-slider" min="0" max="100" value="75" aria-label="Master volume" />
        </label>

        <button id="btn-ctrl-motion" class="control-btn motion-btn" title="Reduced Motion Still View (R)" aria-label="Toggle reduced motion still view">
          <span class="control-icon">🖼️</span>
          <span id="lbl-motion">Still View</span>
        </button>
      </div>
    `;

    document.body.appendChild(bottomBar);

    // Bindings
    bottomBar.querySelector('#btn-ctrl-window')?.addEventListener('click', () => {
      this.store.cycleWindow();
    });

    bottomBar.querySelector('#btn-ctrl-lamp')?.addEventListener('click', () => {
      this.callbacks.onPullCordClick();
      this.store.toggleLamp();
    });

    bottomBar.querySelector('#btn-ctrl-speed')?.addEventListener('click', () => {
      this.store.cycleSpeed();
    });

    bottomBar.querySelector('#btn-ctrl-mute')?.addEventListener('click', () => {
      this.store.toggleMute();
    });

    const volSlider = bottomBar.querySelector('#volume-slider') as HTMLInputElement | null;
    volSlider?.addEventListener('input', (e) => {
      const val = parseInt((e.target as HTMLInputElement).value, 10);
      this.store.setVolume(val / 100);
    });

    bottomBar.querySelector('#btn-ctrl-motion')?.addEventListener('click', () => {
      this.store.toggleReducedMotion();
      const rm = this.store.getState().reducedMotion;
      showToast(rm ? '🖼️ Reduced Motion (Still View) enabled' : '🍃 Parallax motion enabled');
    });
  }

  private mountKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      // Ignore if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'w':
          this.store.cycleWindow();
          showToast(`Window: ${this.store.getState().window}`);
          break;
        case 'l':
          this.callbacks.onPullCordClick();
          this.store.toggleLamp();
          showToast(`Berth Lamp: ${this.store.getState().lamp.toUpperCase()}`);
          break;
        case 's':
          this.store.cycleSpeed();
          showToast(`Speed: ${this.store.getState().speed}`);
          break;
        case 'm':
          this.store.toggleMute();
          showToast(this.store.getState().muted ? '🔇 Muted' : '🔊 Unmuted');
          break;
        case 't':
          this.timer.toggle();
          showToast(this.store.getState().timerActive ? '⏳ Timer started' : '⏸️ Timer paused');
          break;
        case 'r':
          this.store.toggleReducedMotion();
          showToast(`Still View: ${this.store.getState().reducedMotion ? 'ON' : 'OFF'}`);
          break;
        case 'f':
          document.body.classList.toggle('zen-mode');
          showToast(document.body.classList.contains('zen-mode') ? '⛶ Zen Fullscreen ON (Press F or Esc to restore)' : 'UI Restored');
          break;
        case '?':
          this.showHelpModal();
          break;
        case 'escape':
          if (document.body.classList.contains('zen-mode')) {
            document.body.classList.remove('zen-mode');
            showToast('UI Restored');
          }
          this.closeModals();
          break;
      }
    });
  }

  private showHelpModal() {
    this.closeModals();
    const modal = document.createElement('div');
    modal.id = 'help-modal';
    modal.className = 'info-modal-backdrop';

    modal.innerHTML = `
      <div class="info-modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-heading">
        <div class="modal-header">
          <h2 id="modal-heading">Monsoon Window · Guide & Controls</h2>
          <button id="modal-close-btn" class="modal-close" aria-label="Close dialog">✕</button>
        </div>

        <div class="modal-body">
          <h3>Interactive Compartment Objects</h3>
          <ul>
            <li><strong>The Window:</strong> Click the wooden sash or press <code>W</code> to slide between Closed, Half, and Open. Acoustic filters open up as rain rushes in.</li>
            <li><strong>Berth Lamp:</strong> Click the brass pull cord or press <code>L</code>. Illuminates the cabin with warm tungsten light and shifts the scenery into night.</li>
            <li><strong>Landscape:</strong> Click the passing scenery through the window or press <code>S</code> to cycle train speed (Idle, Cruising, Express), shifting the track clatter rhythm.</li>
          </ul>

          <h3>Keyboard Shortcuts</h3>
          <div class="shortcuts-grid">
            <div><kbd>W</kbd> Toggle Window</div>
            <div><kbd>L</kbd> Pull Lamp Cord</div>
            <div><kbd>S</kbd> Cycle Speed</div>
            <div><kbd>M</kbd> Mute / Unmute</div>
            <div><kbd>T</kbd> Toggle Timer</div>
            <div><kbd>R</kbd> Still View (Reduced Motion)</div>
            <div><kbd>?</kbd> Help & Shortcuts</div>
            <div><kbd>Esc</kbd> Close Overlay</div>
          </div>

          <h3>Focus & Study Utilities</h3>
          <p>Use the study timer at the top to focus during study sessions. When the timer finishes, a soothing railway brass chime will sound.</p>
          <p>Share your customized atmosphere anytime with the <strong>Share Atmosphere</strong> button.</p>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector('#modal-close-btn')?.addEventListener('click', () => {
      modal.remove();
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });
  }

  private closeModals() {
    const existing = document.getElementById('help-modal');
    if (existing) existing.remove();
  }

  private updateTimerDisplay() {
    const textEl = document.getElementById('timer-text');
    if (textEl) {
      textEl.textContent = this.timer.getFormattedTime();
    }
  }

  private subscribeToStore() {
    this.store.subscribe((state) => {
      // Update window label
      const lblWindow = document.getElementById('lbl-window');
      if (lblWindow) lblWindow.textContent = state.window.toUpperCase();

      // Update lamp label
      const lblLamp = document.getElementById('lbl-lamp');
      if (lblLamp) lblLamp.textContent = state.lamp.toUpperCase();

      // Update speed label and indicator
      const lblSpeed = document.getElementById('lbl-speed');
      const speedInd = document.getElementById('speed-indicator');
      const speedLabels = { idle: 'Stationary (Idle)', cruising: 'Cruising', express: 'Express Sprint' };
      if (lblSpeed) lblSpeed.textContent = state.speed.toUpperCase();
      if (speedInd) speedInd.textContent = `⚡ ${speedLabels[state.speed]}`;

      // Update mute icon
      const muteIcon = document.getElementById('mute-icon');
      if (muteIcon) {
        muteIcon.textContent = state.muted ? '🔇' : state.volume === 0 ? '🔈' : '🔊';
      }

      // Update volume slider
      const volSlider = document.getElementById('volume-slider') as HTMLInputElement | null;
      if (volSlider && Math.round(state.volume * 100) !== parseInt(volSlider.value, 10)) {
        volSlider.value = Math.round(state.volume * 100).toString();
      }

      // Update motion button
      const motionBtn = document.getElementById('btn-ctrl-motion');
      if (motionBtn) {
        motionBtn.classList.toggle('active', state.reducedMotion);
      }

      // Update timer digits
      this.updateTimerDisplay();

      // Synchronize timer active highlight
      const timerBtn = document.getElementById('timer-toggle-btn');
      if (timerBtn) {
        timerBtn.classList.toggle('running', state.timerActive);
      }
    });
  }
}
