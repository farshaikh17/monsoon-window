import './styles.css';
import { createStore } from './state';
import { deserializePreset, serializePreset } from './preset';
import { AudioEngine } from './audio/engine';
import { SceneRenderer } from './graphics/renderer';
import { StudyTimer } from './ui/timer';
import { ControlsManager } from './ui/controls';
import { showToast } from './ui/toast';

function initApp() {
  const appContainer = document.getElementById('app');
  if (!appContainer) {
    throw new Error('Root #app container not found');
  }

  // 1. Detect URL preset parameters
  const initialHash = window.location.hash;
  const presetPatch = deserializePreset(initialHash);

  // 2. Detect prefers-reduced-motion system setting
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 3. Initialize State Store
  const store = createStore({
    ...presetPatch,
    reducedMotion: presetPatch.reducedMotion ?? prefersReducedMotion,
  });

  // 4. Initialize Audio Engine
  const audioEngine = new AudioEngine();

  // 5. Initialize Study Timer
  const timer = new StudyTimer(store, () => {
    audioEngine.playChime();
    showToast('🔔 Study session complete! Well done.');
  });

  // 6. Initialize Scene Renderer
  const renderer = new SceneRenderer(appContainer, store.getState(), {
    onWindowClick: () => {
      store.cycleWindow();
      const state = store.getState();
      showToast(`Window: ${state.window.toUpperCase()}`);
    },
    onLampClick: () => {
      audioEngine.playPullClick();
      store.toggleLamp();
      const state = store.getState();
      showToast(`Berth Lamp: ${state.lamp.toUpperCase()}`);
    },
    onLandscapeClick: () => {
      store.cycleSpeed();
      const state = store.getState();
      showToast(`Speed: ${state.speed.toUpperCase()}`);
    },
  });

  // 7. Initialize Controls UI
  new ControlsManager(store, timer, {
    onStartAudio: async () => {
      const ok = await audioEngine.init();
      if (ok) {
        store.setAudioInitialized(true);
        audioEngine.updateState(store.getState());
      }
    },
    onPullCordClick: () => {
      audioEngine.playPullClick();
    },
  });

  // 8. Connect State Store to Audio, Renderer, and URL hash
  let hashDebounce: number | null = null;
  store.subscribe((state) => {
    renderer.update(state);
    if (state.audioInitialized) {
      audioEngine.updateState(state);
    }

    // Sync state to URL hash
    if (hashDebounce !== null) {
      clearTimeout(hashDebounce);
    }
    hashDebounce = window.setTimeout(() => {
      const hash = serializePreset(state);
      window.history.replaceState(null, '', hash);
    }, 250);
  });

  // 9. Handle backgrounding / page visibility changes
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // Browsers handle Web Audio in background tabs smoothly, but ensure state consistency
    }
  });

  // 10. Listen for URL hash changes externally (e.g. browser back/forward or preset paste)
  window.addEventListener('hashchange', () => {
    const updatedPatch = deserializePreset(window.location.hash);
    if (Object.keys(updatedPatch).length > 0) {
      store.setState(updatedPatch);
      showToast('Loaded shared preset settings');
    }
  });
}

// Boot on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
