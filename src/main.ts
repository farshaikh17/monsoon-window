import '@fontsource/khand/latin-600.css';
import '@fontsource/khand/latin-700.css';
import '@fontsource/khand/devanagari-600.css';
import '@fontsource/khand/devanagari-700.css';
import '@fontsource/mukta/latin-400.css';
import '@fontsource/mukta/latin-600.css';
import './styles.css';
import { AudioEngine } from './audio/engine';
import { SceneRenderer } from './graphics/renderer';
import { Line, BRAKE } from './journey/world';
import { STATIONS, nextStationIndex } from './journey/stations';
import { deserializePreset, serializePreset } from './preset';
import { createStore } from './state';
import type { TimeOfDay, WindowState } from './types';
import { Controls } from './ui/controls';
import { StudyTimer } from './ui/timer';
import { showToast } from './ui/toast';

const PLACE_KEY = 'monsoon-window.station';
function savedStation(): number {
  try { const n = Number(localStorage.getItem(PLACE_KEY)); return Number.isInteger(n) && n >= 0 && n < STATIONS.length ? n : 0; } catch { return 0; }
}
function saveStation(n: number) { try { localStorage.setItem(PLACE_KEY, String(n)); } catch { /* private window: the place is not kept */ } }

async function start() {
  const host = document.getElementById('app')!;
  // The signboards are painted with these, so they must arrive first.
  await Promise.race([Promise.all([document.fonts.load('700 40px Khand', 'Roha'), document.fonts.load('700 40px Khand', 'रोहा'), document.fonts.load('600 20px Khand', 'खि')]), new Promise((r) => setTimeout(r, 3000))]);

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const preset = deserializePreset(location.hash);
  if (preset.speed === 'idle') preset.speed = 'cruising'; // nothing leaves the station halted
  const store = createStore({ ...preset, reducedMotion: preset.reducedMotion ?? calm, stationIndex: savedStation() });
  const line = new Line(store.getState().stationIndex);
  const scene = new SceneRenderer(host, line, store.getState());
  const audio = new AudioEngine(line);
  scene.onLightning = (d) => audio.thunder(d);

  let stopAsked = false;
  const timer = new StudyTimer(store, () => askToStop());
  const nextIndex = () => nextStationIndex(store.getState().stationIndex);

  function askToStop() {
    if (stopAsked || store.getState().phase === 'station') return;
    stopAsked = true; line.reserve();
    store.setState({ stopRequested: true, speed: store.getState().speed === 'idle' ? 'cruising' : store.getState().speed });
  }
  function arrived() {
    const i = nextIndex(); stopAsked = false; timer.reset(); saveStation(i); scene.chaiFill = 1;
    store.setState({ phase: 'station', stationIndex: i, stopRequested: false }); scene.setBoards(i); audio.playChime(); document.body.classList.remove('settled');
  }
  async function board() {
    if (store.getState().phase !== 'station') return;
    void sound();
    line.depart(); store.setState({ phase: 'riding', timerRemainingSeconds: store.getState().timerDurationMinutes * 60 });
    if (!store.getState().openEnded) timer.start();
    audio.horn(); if (store.getState().reducedMotion) line.cutToOpen();
  }
  async function sound() {
    if (await audio.init()) { if (!store.getState().audioInitialized) store.setAudioInitialized(true); audio.updateState(store.getState()); }
  }
  function pullChain() {
    void sound(); const s = store.getState(); scene.pullChain(); audio.chainPull();
    if (s.phase === 'station') { showToast('The train is already standing at the platform.'); return; }
    if (s.phase === 'arriving' || stopAsked) { showToast('Already slowing for the next station.'); return; }
    if (s.speed === 'idle') { store.setSpeed('cruising'); if (!s.openEnded) timer.start(); audio.horn(); }
    else { store.setSpeed('idle'); if (!s.openEnded) timer.pause(); showToast(s.openEnded ? 'Train stopped' : 'Train stopped, timer paused'); }
  }
  const moveWindow = (w: WindowState) => { if (store.getState().window !== w) { audio.sash(); store.setWindow(w); } };

  const controls = new Controls(store, {
    board: () => void board(),
    stopAtNext: () => { timer.pause(); askToStop(); },
    pullChain,
    toggleLamp: () => { void sound(); scene.pullLamp(); audio.playPullClick(); store.toggleLamp(); },
    cycleWindow: () => { void sound(); audio.sash(); store.cycleWindow(); },
    sip: () => { void sound(); if (scene.chaiFill <= 0.05) { showToast('The glass is empty. It is filled again at the next station.'); return; } audio.sip(); scene.chaiFill = Math.max(0, scene.chaiFill - 0.2); },
    horn: () => { void sound().then(() => audio.horn()); },
  });
  scene.onLayout = (l) => controls.place(l); controls.place(scene.layout);

  // Glass: drag the rail to slide the window, drag the pane to draw on it.
  let hold: 'rail' | 'glass' | null = null, px = 0, py = 0;
  const edge = () => scene.layout.win.y + scene.layout.win.h * (1 - scene.sash * 0.94);
  const over = (x: number, y: number): 'rail' | 'glass' | null => {
    const { win } = scene.layout; if (x < win.x || x > win.x + win.w || y < win.y || y > win.y + win.h) return null;
    return Math.abs(y - edge()) < 26 || (y > edge() - 34 && scene.sash < 0.05) ? 'rail' : y < edge() ? 'glass' : null;
  };
  const cv = scene.canvas;
  cv.addEventListener('pointerdown', (e) => { hold = over(e.clientX, e.clientY); px = e.clientX; py = e.clientY; if (!hold) return; void sound(); cv.setPointerCapture(e.pointerId); if (hold === 'rail') scene.sashHeld = true; else scene.drawOnGlass(px, py, px, py); });
  cv.addEventListener('pointermove', (e) => {
    if (!hold) { const o = over(e.clientX, e.clientY); cv.style.cursor = o === 'rail' ? 'ns-resize' : o === 'glass' ? 'crosshair' : 'default'; return; }
    if (hold === 'rail') { scene.sash = Math.max(0, Math.min(1, scene.sash - (e.clientY - py) / (scene.layout.win.h * 0.94))); }
    else for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { if (p.clientY < edge() - 4) scene.drawOnGlass(px, py, p.clientX, p.clientY); px = p.clientX; py = p.clientY; }
    px = e.clientX; py = e.clientY;
  });
  const release = () => { if (hold === 'rail') { scene.sashHeld = false; moveWindow(scene.sash < 0.25 ? 'closed' : scene.sash < 0.75 ? 'half' : 'open'); } hold = null; };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);

  // The link in the address bar always matches the view.
  let hash = '', saving = 0;
  store.subscribe((s) => {
    audio.updateState(s);
    const h = serializePreset(s); if (h === hash) return; hash = h;
    clearTimeout(saving); saving = window.setTimeout(() => { try { history.replaceState(null, '', h); } catch { /* sandboxed frame */ } }, 250);
  });
  window.addEventListener('hashchange', () => {
    const p = deserializePreset(location.hash); if (!Object.keys(p).length) return;
    if (store.getState().phase !== 'station') { delete p.timerDurationMinutes; delete p.timerRemainingSeconds; delete p.speed; } else if (p.speed === 'idle') p.speed = 'cruising';
    store.setState(p);
  });

  function advance(dt: number) {
    const s = store.getState(); if (s.phase === 'station') { line.v = 0; return; }
    const left = s.timerRemainingSeconds;
    if (s.timerActive && !stopAsked) { if (left <= 60) line.reserve(); if (left <= line.stopSeconds()) stopAsked = true; }
    if (s.reducedMotion) {
      // No travelling shots: hold one view, then cut to the platform.
      if (stopAsked && (left <= 0 || !s.timerActive)) { line.cutToStation(nextIndex()); arrived(); }
      return;
    }
    if (stopAsked && s.phase === 'riding' && line.tryPlaceStation(nextIndex())) store.setState({ phase: 'arriving' });
    for (let rest = dt; rest > 0; rest -= 0.05) if (line.step(Math.min(0.05, rest), s.speed)) { arrived(); return; }
  }
  let then = performance.now();
  const step = (now: number) => { const dt = Math.max(0, Math.min(5, (now - then) / 1000)); then = now; advance(dt); return Math.min(dt, 0.1); };
  const frame = (now: number) => { scene.render(step(now), store.getState()); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  // Frames stop in a background tab, but the train must not.
  setInterval(() => { if (document.hidden) step(performance.now()); }, 500);

  if (new URLSearchParams(location.search).get('mode') === 'showcase') showcase();
  /** Hands-free tour for demos: rides on its own until someone touches it. */
  function showcase() {
    store.setState({ openEnded: true }); void board();
    const looks: [TimeOfDay, WindowState, boolean][] = [['day', 'half', false], ['dusk', 'closed', true], ['night', 'closed', true], ['night', 'open', false], ['day', 'open', false], ['day', 'closed', false]];
    let i = 0; const id = setInterval(() => { const [time, w, lamp] = looks[i++ % looks.length]; store.setState({ time, window: w, lamp: lamp ? 'on' : 'off' }); }, 11000);
    const stop = () => { clearInterval(id); void sound(); }; addEventListener('pointerdown', stop, { once: true }); addEventListener('keydown', stop, { once: true });
  }
  if (import.meta.env.DEV) Object.assign(window, { __mw: { store, line, scene, askToStop, BRAKE } });
}

start().catch((err) => {
  console.error(err);
  document.getElementById('app')!.innerHTML = '<p class="fail">This browser could not draw the scene. Turn on hardware acceleration in its settings, or open the page in a current version of Chrome, Edge, Firefox or Safari.</p>';
});
