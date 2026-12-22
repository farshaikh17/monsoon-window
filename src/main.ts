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
import { describeMinutes, loadRides, saveRides, tally, type Ride } from './journey/rides';
import { RAGAS } from './audio/raga';
import { deserializePreset, serializePreset } from './preset';
import { createStore } from './state';
import type { CompartmentState, TimeOfDay, WindowState } from './types';
import { Controls } from './ui/controls';
import { StudyTimer } from './ui/timer';
import { TicketBook } from './ui/book';
import { TicketShow } from './ui/show';
import { showToast } from './ui/toast';

const TASTE_KEY = 'monsoon-window.taste';
const PLACE_KEY = 'monsoon-window.station';
function savedStation(): number {
  try { const n = Number(localStorage.getItem(PLACE_KEY)); return Number.isInteger(n) && n >= 0 && n < STATIONS.length ? n : 0; } catch { return 0; }
}
function saveStation(n: number) { try { localStorage.setItem(PLACE_KEY, String(n)); } catch { /* private window: the place is not kept */ } }

/** The passenger's own settings, kept between visits. A shared link overrides them. */
function savedTaste(): Partial<CompartmentState> {
  try {
    const t = JSON.parse(localStorage.getItem(TASTE_KEY) ?? '{}'), ok = (n: unknown) => typeof n === 'number' && n >= 0 && n <= 1, m = t.mix;
    return { ...deserializePreset(typeof t.look === 'string' ? t.look : ''), ...(m && ok(m.rain) && ok(m.train) && ok(m.music) ? { mix: { rain: m.rain, train: m.train, music: m.music } } : {}) };
  } catch { return {}; }
}

async function start() {
  const host = document.getElementById('app')!;
  // The signboards are painted with these, so they must arrive first.
  await Promise.race([Promise.all([document.fonts.load('700 40px Khand', 'Roha'), document.fonts.load('700 40px Khand', 'रोहा'), document.fonts.load('600 20px Khand', 'खि')]), new Promise((r) => setTimeout(r, 3000))]);

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const preset = deserializePreset(location.hash), taste = savedTaste(); if (taste.speed === 'idle') delete taste.speed;
  if (preset.speed === 'idle') preset.speed = 'cruising'; // nothing leaves the station halted
  const store = createStore({ ...taste, ...preset, reducedMotion: preset.reducedMotion ?? calm, stationIndex: savedStation() });
  const line = new Line(store.getState().stationIndex);
  const scene = new SceneRenderer(host, line, store.getState());
  const audio = new AudioEngine(line);
  scene.onLightning = (d) => audio.thunder(d);

  let rides: Ride[] = loadRides(STATIONS.length), ridden = 0, haltEnds = 0, haltTimer = 0, awake: { release(): Promise<void> } | null = null;
  const show = new TicketShow(() => scene.layout.diary, audio, () => store.getState().reducedMotion);
  const book = new TicketBook(() => rides, () => { rides = []; saveRides(rides); });
  const newRide = (minutes: number): Ride => ({ from: store.getState().stationIndex, to: nextIndex(), minutes, task: store.getState().task.trim(), at: Date.now() });
  /** A phone on the desk should keep showing the view. */
  const stayAwake = async (on: boolean) => { try { if (on && !document.hidden) awake = await navigator.wakeLock.request('screen'); else { await awake?.release(); awake = null; } } catch { /* not offered here */ } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && store.getState().phase !== 'station') void stayAwake(true); });
  function endHalt() { clearInterval(haltTimer); if (store.getState().haltSeconds) store.setState({ haltSeconds: 0 }); }
  function halt(minutes: number) {
    haltEnds = Date.now() + minutes * 60000; store.setState({ haltSeconds: minutes * 60 });
    haltTimer = window.setInterval(() => { const left = Math.max(0, Math.round((haltEnds - Date.now()) / 1000)); store.setState({ haltSeconds: left }); if (!left) { clearInterval(haltTimer); audio.horn(); showToast('Break over. The train is ready when you are.', 6000); } }, 1000);
  }

  let stopAsked = false;
  const timer = new StudyTimer(store, () => askToStop());
  const nextIndex = () => nextStationIndex(store.getState().stationIndex);

  function askToStop() {
    if (stopAsked || store.getState().phase === 'station') return;
    stopAsked = true; line.reserve();
    store.setState({ stopRequested: true, speed: store.getState().speed === 'idle' ? 'cruising' : store.getState().speed });
  }
  function arrived() {
    const s = store.getState(), i = nextIndex(), full = !s.openEnded && (!s.stopRequested || s.timerRemainingSeconds <= 0), minutes = full ? s.timerDurationMinutes : Math.floor((s.openEnded ? ridden : s.timerDurationMinutes * 60 - s.timerRemainingSeconds) / 60), ride = newRide(minutes);
    rides.push(ride); saveRides(rides); lean(false); void stayAwake(false); void show.stamp(ride, rides.length);
    stopAsked = false; timer.reset(); saveStation(i); scene.chaiFill = 1;
    store.setState({ phase: 'station', stationIndex: i, stopRequested: false }); scene.setBoards(i); audio.playChime(); document.body.classList.remove('settled'); if (minutes >= 15) halt(minutes >= 45 ? 10 : 5);
  }
  async function board() {
    if (store.getState().phase !== 'station') return;
    void sound(); endHalt(); ridden = 0; void stayAwake(true); void show.issue(newRide(store.getState().openEnded ? 0 : store.getState().timerDurationMinutes), rides.length + 1);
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

  function lean(on = scene.leanTo === 0) { scene.leanTo = on ? 1 : 0; controls.leaning(on); }
  function toggleRadio() { void sound().then(() => { const on = !store.getState().radio; audio.knob(); store.setState({ radio: on }); if (on) showToast(`On the radio: raga ${RAGAS[store.getState().time].name}`); }); }
  function takeSeat() { void sound(); scene.leanTo = 0; controls.welcome('', false); }

  const controls = new Controls(store, {
    board: () => void board(),
    stopAtNext: () => { timer.pause(); askToStop(); },
    pullChain,
    toggleLamp: () => { void sound(); scene.pullLamp(); audio.playPullClick(); store.toggleLamp(); },
    cycleWindow: () => { void sound(); audio.sash(); store.cycleWindow(); },
    sip: () => { void sound(); if (scene.chaiFill <= 0.05) { showToast('The glass is empty. It is filled again at the next station.'); return; } audio.sip(); scene.chaiFill = Math.max(0, scene.chaiFill - 0.2); },
    horn: () => { void sound().then(() => audio.horn()); },
    toggleRadio, openBook: () => book.show(), lean: () => lean(), takeSeat,
  });
  scene.onView = (v) => controls.view(v, scene.layout); controls.leaning(false);
  scene.onLayout = (l) => controls.place(l); controls.place(scene.layout);

  // Glass: drag the rail to slide the window, drag the pane to draw on it.
  let hold: 'rail' | 'glass' | null = null, px = 0, py = 0;
  const edge = () => scene.layout.win.y + scene.layout.win.h * (1 - scene.sash * 0.94);
  const over = (x: number, y: number): 'rail' | 'glass' | null => {
    const { win } = scene.layout; if (x < win.x || x > win.x + win.w || y < win.y || y > win.y + win.h) return null;
    return Math.abs(y - edge()) < 26 || (y > edge() - 34 && scene.sash < 0.05) ? 'rail' : y < edge() ? 'glass' : null;
  };
  const cv = scene.canvas, at = (e: PointerEvent) => scene.toRoom(e.clientX, e.clientY);
  window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') scene.headTo = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 }; }, { passive: true });
  cv.addEventListener('pointerdown', (e) => { const q = at(e); hold = over(q.x, q.y); px = q.x; py = q.y; if (!hold) return; void sound(); cv.setPointerCapture(e.pointerId); if (hold === 'rail') scene.sashHeld = true; else scene.drawOnGlass(px, py, px, py); });
  cv.addEventListener('pointermove', (e) => {
    const q = at(e); if (!hold) { const o = over(q.x, q.y); cv.style.cursor = o === 'rail' ? 'ns-resize' : o === 'glass' ? 'crosshair' : 'default'; return; }
    if (hold === 'rail') { scene.sash = Math.max(0, Math.min(1, scene.sash - (q.y - py) / (scene.layout.win.h * 0.94))); }
    else for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const g = at(p); if (g.y < edge() - 4) scene.drawOnGlass(px, py, g.x, g.y); px = g.x; py = g.y; }
    px = q.x; py = q.y;
  });
  const release = () => { if (hold === 'rail') { scene.sashHeld = false; moveWindow(scene.sash < 0.25 ? 'closed' : scene.sash < 0.75 ? 'half' : 'open'); } hold = null; };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);

  // The link in the address bar always matches the view.
  let hash = '', saving = 0;
  store.subscribe((s) => {
    audio.updateState(s);
    const h = serializePreset(s), all = h + JSON.stringify(s.mix); if (all === hash) return; hash = all;
    clearTimeout(saving); saving = window.setTimeout(() => { try { localStorage.setItem(TASTE_KEY, JSON.stringify({ look: h, mix: s.mix })); } catch { /* private window */ } try { history.replaceState(null, '', h); } catch { /* sandboxed frame */ } }, 250);
  });
  window.addEventListener('hashchange', () => {
    const p = deserializePreset(location.hash); if (!Object.keys(p).length) return;
    if (store.getState().phase !== 'station') { delete p.timerDurationMinutes; delete p.timerRemainingSeconds; delete p.speed; } else if (p.speed === 'idle') p.speed = 'cruising';
    store.setState(p);
  });

  function advance(dt: number) {
    const s = store.getState(); if (s.phase === 'station') { line.v = 0; return; }
    if (s.speed !== 'idle') ridden += dt;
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
  const step = (now: number) => { const dt = Math.max(0, Math.min(120, (now - then) / 1000)); then = now; advance(dt); return Math.min(dt, 0.1); };
  const frame = (now: number) => { scene.render(step(now), store.getState()); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  // Frames stop in a background tab, but the train must not.
  setInterval(() => { if (document.hidden) step(performance.now()); }, 500);

  const t = tally(rides, Date.now()), here = STATIONS[store.getState().stationIndex], tour = new URLSearchParams(location.search).get('mode') === 'showcase';
  if (!tour) { scene.lean = scene.leanTo = 1; controls.welcome(t.rides ? `Welcome back. Your train is standing at ${here.name}${t.minutes ? `, ${describeMinutes(t.minutes)} into your journey` : ''}.` : 'A seat by the window, and an hour to yourself while the rain comes down the coast.', true); }
  document.body.classList.add('ready');
  if (tour) showcase();
  /** Hands-free tour for demos: rides on its own until someone touches it. */
  function showcase() {
    store.setState({ openEnded: true }); void board();
    const looks: [TimeOfDay, WindowState, boolean][] = [['dawn', 'open', false], ['day', 'half', false], ['dusk', 'closed', true], ['night', 'closed', true], ['night', 'open', false], ['day', 'open', false], ['day', 'closed', false]];
    let i = 0; const id = setInterval(() => { const [time, w, lamp] = looks[i++ % looks.length]; store.setState({ time, window: w, lamp: lamp ? 'on' : 'off' }); }, 11000);
    const stop = () => { clearInterval(id); void sound(); }; addEventListener('pointerdown', stop, { once: true }); addEventListener('keydown', stop, { once: true });
  }
  if (import.meta.env.DEV) Object.assign(window, { __mw: { store, line, scene, askToStop, BRAKE, audio, rides: () => rides, takeSeat } });
  else if (!import.meta.env.VITE_PREVIEW && 'serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}

start().catch((err) => {
  console.error(err);
  document.getElementById('app')!.innerHTML = '<p class="fail">This browser could not draw the scene. Turn on hardware acceleration in its settings, or open the page in a current version of Chrome, Edge, Firefox or Safari.</p>';
});
