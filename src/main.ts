import '@fontsource/khand/latin-600.css';
import '@fontsource/khand/latin-700.css';
import '@fontsource/khand/devanagari-600.css';
import '@fontsource/khand/devanagari-700.css';
import '@fontsource/catamaran/tamil-700.css';
import '@fontsource/hind-siliguri/bengali-700.css';
import '@fontsource/noto-nastaliq-urdu/arabic-700.css';
import '@fontsource/mukta/latin-400.css';
import '@fontsource/mukta/latin-600.css';
import './styles.css';
import { AudioEngine } from './audio/engine';
import { LEVELS, Pace } from './graphics/pace';
import { SceneRenderer, boardFonts } from './graphics/renderer';
import { Line, BRAKE } from './journey/world';
import { STATIONS, nextStationIndex, routeOf, weatherAt } from './journey/stations';
import { describeMinutes, loadRides, saveRides, tally, type Ride } from './journey/rides';
import { RAGAS } from './audio/raga';
import { trainFor, trainOf, type TrainId } from './journey/trains';
import { createShareableUrl, deserializePreset, serializePreset } from './preset';
import { lightAt, readInvite, whereIs, writeInvite } from './journey/together';
import { MOODS, ROAM, moodById, readMood } from './journey/moods';
import { createStore } from './state';
import type { CompartmentState, Mix, TimeOfDay, WindowState } from './types';
import { Controls } from './ui/controls';
import { StudyTimer } from './ui/timer';
import { TicketBook } from './ui/book';
import { Departures } from './ui/departures';
import { Postcard } from './ui/postcard';
import { TicketShow } from './ui/show';
import { TrainShed } from './ui/trains';
import { Zen } from './ui/zen';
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
    return { ...(t.byClock !== false ? { byClock: true } : {}), ...deserializePreset(typeof t.look === 'string' ? t.look : ''), ...(m && ok(m.rain) && ok(m.train) && ok(m.music) ? { mix: { rain: m.rain, train: m.train, music: m.music, voice: ok(m.voice) ? m.voice : 0.7 } } : {}) };
  } catch { return { byClock: true }; }
}

async function start() {
  const host = document.getElementById('app')!;
  const preset = deserializePreset(location.hash), invite = readInvite(location.hash); if (preset.stationIndex !== undefined && preset.stationIndex >= STATIONS.length) delete preset.stationIndex;
  let gift = invite ? undefined : readMood(location.hash);
  if (gift) Object.assign(preset, { time: gift.time, rain: gift.rain, window: gift.window });
  const begin = invite?.station ?? gift?.station ?? preset.stationIndex ?? savedStation();
  // The signboards are painted with these, so they must arrive first.
  await Promise.race([Promise.all([document.fonts.load('700 40px Khand', 'Roha'), document.fonts.load('700 40px Catamaran', 'உதகை'), document.fonts.load('700 40px Khand', 'रोहा'), document.fonts.load('600 20px Khand', 'खि'), boardFonts(begin)]), new Promise((r) => setTimeout(r, 3000))]);

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const taste = savedTaste(); if (taste.speed === 'idle') delete taste.speed;
  if (preset.speed === 'idle') preset.speed = 'cruising'; // nothing leaves the station halted
  const store = createStore({ window: 'open', ...taste, ...preset, reducedMotion: preset.reducedMotion ?? calm, stationIndex: begin });
  if (preset.rain || taste.rain) store.setState({ rain: weatherAt(begin, store.getState().rain) }); else store.setState({ rain: routeOf(begin).sky[0] });
  if (preset.time) store.setState({ byClock: false }); else if (store.getState().byClock) store.setState({ time: lightAt(new Date()) });
  const line = new Line(store.getState().stationIndex); if (gift) { line.depart(); line.cutTo(gift.x); }
  // If the page went down while drawing last time, draw lightly from now on.
  const LIGHT = 'monsoon-window.light', DRAWING = 'monsoon-window.drawing', keep = (k: string, v: string) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* private window */ } }, kept = (k: string) => { try { return !!localStorage.getItem(k); } catch { return false; } };
  if (kept(DRAWING)) keep(LIGHT, '1'); keep(DRAWING, '1'); addEventListener('pagehide', () => keep(DRAWING, '')); addEventListener('pageshow', (e) => { if (e.persisted) keep(DRAWING, '1'); });
  const scene = new SceneRenderer(host, line, store.getState(), new Pace(kept(LIGHT) ? 0 : LEVELS.length - 1)); await scene.ready;
  scene.onLost = (forGood) => { keep(LIGHT, '1'); const box = document.getElementById('light') as HTMLInputElement | null; if (box) box.checked = true; showToast(forGood ? 'The picture has stopped, but your timer is still running.' : 'Your graphics were overloaded, so the picture is lighter now.', 8000); };
  const audio = new AudioEngine(line);
  scene.onLightning = (d) => audio.thunder(d);

  let rides: Ride[] = loadRides(STATIONS.length), ridden = 0, haltEnds = 0, haltTimer = 0, tellMe = false, awake: { release(): Promise<void> } | null = null;
  const show = new TicketShow(() => scene.layout.diary, audio, () => store.getState().reducedMotion);
  const book = new TicketBook(() => rides, () => { rides = []; saveRides(rides); });
  const newRide = (minutes: number): Ride => ({ from: store.getState().stationIndex, to: nextIndex(), minutes, task: store.getState().task.trim(), at: Date.now(), train: trainFor(store.getState()) });
  const departures = new Departures(() => store.getState().stationIndex, () => tally(rides, Date.now()).stamps, goTo), postcard = new Postcard();
  /** Walks over to another platform. */
  function goTo(i: number) {
    if (store.getState().phase !== 'station') return; endHalt(); endWait(); const rain = routeOf(i) === routeOf(store.getState().stationIndex) ? store.getState().rain : routeOf(i).sky[0];
    audio.hush(); line.moveTo(i); void scene.travel(i); audio.announce(i, 1.8); scene.halt = 0; saveStation(i); store.setState({ stationIndex: i, legs: 1, rain });
  }
  /** A line on the desktop, when the passenger has asked for one and is looking elsewhere. */
  const tell = (title: string, body: string) => { try { if (tellMe && document.hidden) new Notification(title, { body, icon: './icon-192.png' }); } catch { /* not offered here */ } };
  let waiter = 0;
  function endWait() { clearInterval(waiter); if (store.getState().departsIn) store.setState({ departsIn: 0 }); }
  /** Holds a shared train at the platform until its time. */
  function waitFor(at: number) {
    endWait(); endHalt(); const tick = () => { const left = Math.ceil((at - Date.now()) / 1000); if (left <= 0) { endWait(); void board((Date.now() - at) / 1000); } else store.setState({ departsIn: left }); }; waiter = window.setInterval(tick, 500); tick();
  }
  /** A phone on the desk should keep showing the view. */
  const stayAwake = async (on: boolean) => { try { if (on && !document.hidden) awake = await navigator.wakeLock.request('screen'); else { await awake?.release(); awake = null; } } catch { /* not offered here */ } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.body.classList.contains('opening')) audio.revive(); if (!document.hidden && !zen.asleep && store.getState().phase !== 'station') void stayAwake(true); });
  function endHalt() { clearInterval(haltTimer); if (store.getState().haltSeconds) store.setState({ haltSeconds: 0 }); }
  function halt(minutes: number) {
    haltEnds = Date.now() + minutes * 60000; store.setState({ haltSeconds: minutes * 60 });
    haltTimer = window.setInterval(() => { const left = Math.max(0, Math.round((haltEnds - Date.now()) / 1000)); store.setState({ haltSeconds: left }); if (left === 14 && store.getState().legs > 1) audio.leaving(); if (!left) { clearInterval(haltTimer); const on = store.getState().legs > 1; tell('Break over', on ? `Leaving for ${STATIONS[nextIndex()].name}` : 'The train is ready when you are.'); if (on) { store.setState({ legs: store.getState().legs - 1 }); void show.putAway(); void board(); } else { audio.horn(); showToast('Break over. The train is ready when you are.', 6000); } } }, 1000);
  }

  let then = 0;
  let stopAsked = false, missed = 0, poured = true;
  const timer = new StudyTimer(store, () => askToStop());
  const nextIndex = () => nextStationIndex(store.getState().stationIndex);

  function askToStop() {
    if (stopAsked || store.getState().phase === 'station') return;
    stopAsked = true; line.reserve();
    store.setState({ stopRequested: true, speed: store.getState().speed === 'idle' ? 'cruising' : store.getState().speed });
  }
  function arrived() {
    if (store.getState().zen && store.getState().openEnded) { const i = nextIndex(); stopAsked = false; poured = false; roamed = 0; if (!fromHome) saveStation(i); store.setState({ phase: 'station', stationIndex: i, stopRequested: false }); scene.setBoards(i); return; }
    if (store.getState().zen) setZen(false);
    const s = store.getState(), i = nextIndex(), full = !s.openEnded && (!s.stopRequested || s.timerRemainingSeconds <= 0), minutes = full ? s.timerDurationMinutes - missed : Math.floor((s.openEnded ? ridden : s.timerDurationMinutes * 60 - s.timerRemainingSeconds) / 60), ride = newRide(minutes);
    rides.push(ride); saveRides(rides); lean(false); void stayAwake(false); void show.stamp(ride, rides.length); tell(`Arrived at ${STATIONS[i].name}`, minutes ? `${describeMinutes(minutes)} ridden${ride.task ? `: ${ride.task}` : ''}` : 'Your ticket is stamped.');
    if (!full) store.setState({ legs: 1 });
    stopAsked = false; timer.reset(); saveStation(i); poured = false;
    store.setState({ phase: 'station', stationIndex: i, stopRequested: false }); scene.setBoards(i); audio.playChime(); audio.announce(i, 2.6); if (zenRide) { zenRide = false; store.setState({ openEnded: false }); } document.body.classList.remove('settled'); if (minutes >= 15 || (full && store.getState().legs > 1)) halt(minutes >= 45 ? 10 : 5);
  }
  /** `gone` seconds ago, for a train someone else is already on. */
  async function board(gone = 0) {
    if (store.getState().phase !== 'station') return;
    void sound(); endHalt(); endWait(); if (gone > 0) store.setState({ openEnded: false }); ridden = 0; void stayAwake(true); audio.hush(); if (!store.getState().zen) void show.issue(newRide(store.getState().openEnded ? 0 : store.getState().timerDurationMinutes), rides.length + 1);
    line.depart(); store.setState({ phase: 'riding', timerRemainingSeconds: Math.max(30, Math.round(store.getState().timerDurationMinutes * 60 - gone)) });
    if (gone > 1) { for (let t = 0; t < gone; t += 0.05) line.step(0.05, 'cruising'); ridden = gone; }
    missed = Math.floor(gone / 60);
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
  function takeSeat() {
    if (gift) { startMood(gift.id); return; }
    void sound().then(() => { if (store.getState().phase === 'station') audio.announce(store.getState().stationIndex, 0.8); }); scene.leanTo = 0; scene.halt = 0; controls.welcome('', false); if (!joining) { controls.welcomeAboard(); return; } const q = whereIs(joining, Date.now()); store.setTimerDuration(joining.minutes); store.setState({ openEnded: false, speed: 'cruising' });
    if (q.state === 'waiting') waitFor(joining.departs); else if (q.state === 'running') void board(q.seconds); else showToast('That train has come in. You can board the next one.', 5000); joining = null;
  }
  let joining = invite, zenRide = false, before: Partial<CompartmentState> = {}, seat = -1, mood = '', fromHome = false, roamed = 0, shone = 0, passing = false;
  const ZEN_MIX = 'monsoon-window.zenmix';
  /** The passenger's own balance for resting, once they have set one. */
  const restMix = (own: Mix): Mix => { try { const m = JSON.parse(localStorage.getItem(ZEN_MIX) ?? 'null'); return m && [m.rain, m.train, m.music].every((n) => typeof n === 'number' && n >= 0 && n <= 1) ? { ...own, rain: m.rain, train: m.train, music: m.music } : own; } catch { return own; } };
  const zen = new Zen({ pick: (id) => startMood(id), share: () => send(mood), state: () => store.getState(), passing: () => passing, mood: () => mood,
    level: (part, value) => { if (part === 'volume') store.setState({ volume: value, muted: false }); else { const mix = { ...store.getState().mix, [part]: value }; store.setState({ mix, radio: mix.music > 0 }); keep(ZEN_MIX, JSON.stringify(mix)); } },
    light: (t) => { passing = t === 'pass'; shone = 0; if (t !== 'pass') store.setState({ time: t, byClock: false }); },
    leave: () => setZen(false), sound: (level, s) => audio.fade(level, s), rest: (on) => { void stayAwake(!on); if (!on) then = performance.now(); } });
  /** Zen: straight to the window, moving, with nothing asked of you. */
  function setZen(on = !store.getState().zen) {
    const s = store.getState(); if (on === s.zen) return; if (on && gift) { startMood(gift.id); return; }
    if (on) {
      if (document.body.classList.contains('opening')) { controls.welcome('', false); joining = null; }
      void sound(); audio.hush(); endHalt(); endWait(); void show.putAway(); remember(s); mood = ''; fromHome = false; roamed = 0; passing = false; document.body.classList.remove('bare');
      const mix = restMix(s.mix); store.setState({ zen: true, mix, radio: mix.music > 0, speed: s.speed === 'idle' && !s.timerActive && s.openEnded ? 'cruising' : s.speed });
      if (s.phase === 'station') { zenRide = !s.openEnded; store.setState({ openEnded: true, legs: 1 }); void board(); }
      lean(true); zen.enter(!store.getState().openEnded);
    } else {
      zen.leave(); store.setState({ zen: false, ...before, ...(fromHome ? {} : { rain: s.rain }), ...(before.byClock ? { time: lightAt(new Date()) } : {}) }); if (!fromHome) saveStation(store.getState().stationIndex);
      if (fromHome) home(); else { if (zenRide && store.getState().phase === 'station') { zenRide = false; store.setState({ openEnded: false }); } lean(false); controls.focusZen(); }
    }
  }
  const remember = (s: CompartmentState) => { before = { radio: s.radio, mix: s.mix, byClock: s.byClock, time: s.time, rain: s.rain, lamp: s.lamp, window: s.window }; };
  /** A view is a trip out and back: the passenger's own seat, light and weather wait for them. */
  function keepSeat() {
    const s = store.getState(); remember(s); seat = s.stationIndex; if (!gift) return;
    seat = savedStation(); before = { ...before, byClock: taste.byClock ?? true, time: taste.time ?? 'day', window: taste.window ?? 'open', lamp: taste.lamp ?? 'off', rain: weatherAt(seat, taste.rain ?? routeOf(seat).sky[0]) }; gift = undefined;
  }
  function decline() { if (!gift && !joining) return; if (gift) { keepSeat(); store.setState({ ...before, ...(before.byClock ? { time: lightAt(new Date()) } : {}) }); } joining = null; home(); }
  /** One tap from anywhere to a calm view, already moving. */
  function startMood(id: string) {
    const m = moodById(id); if (!m) return; const s = store.getState();
    if (!s.zen) { fromHome = document.body.classList.contains('opening'); if (fromHome) keepSeat(); else remember(s); zenRide = !s.openEnded; }
    gift = undefined;
    controls.welcome('', false); void sound(); audio.hush(); endHalt(); endWait(); joining = null; void show.putAway(); timer.reset(); void stayAwake(true); document.body.classList.remove('bare');
    mood = m.id; stopAsked = false; ridden = roamed = shone = 0; passing = false; scene.halt = 0;
    line.moveTo(m.station); line.depart(); line.cutTo(m.x); void scene.travel(m.station, true); const mix = restMix(m.mix);
    store.setState({ zen: true, stationIndex: m.station, phase: 'riding', openEnded: true, stopRequested: false, legs: 1, speed: 'cruising', byClock: false, time: m.time, rain: m.rain, window: m.window, lamp: 'off', mix, radio: mix.music > 0 });
    lean(true); zen.enter(false); zen.breathe(!!m.breathe);
    // A refresh or a bookmark comes back to this view.
    clearTimeout(saving); hash = ''; try { history.replaceState(null, '', `#mood=${m.id}`); } catch { /* sandboxed frame */ }
  }
  /** Back to the first screen, with the train at a platform again. */
  function home() {
    const i = seat < 0 ? store.getState().stationIndex : seat; seat = -1; stopAsked = false; document.body.classList.remove('settled'); line.moveTo(i); void scene.travel(i, true); void stayAwake(false); audio.quiet(); if (zenRide) { zenRide = false; store.setState({ openEnded: false }); }
    store.setState({ phase: 'station', stationIndex: i, stopRequested: false }); scene.leanTo = 1; controls.welcome('Take a window seat on an Indian train. Rest your eyes, or work until the next station.', true, rides.length ? `Continue from ${STATIONS[i].name}` : '', rides.length ? 'Or go somewhere else' : 'Where would you like to go?');
  }
  /** In Zen the train looks after itself: on down the line, a short stand at each station, and away again. */
  function roam(dt: number) {
    const s = store.getState(); if (!s.zen || !s.openEnded) return;
    if (passing && (shone += dt) > ROAM.light) { shone = 0; store.cycleTime(); }
    roamed += dt; if (s.phase === 'riding' && !stopAsked && roamed > ROAM.ride) askToStop();
    // Far down the line the numbers grow too large to draw smoothly, so begin again from here.
    if (s.phase === 'station' && roamed > ROAM.halt) { roamed = 0; if (line.x > 40000) { line.moveTo(s.stationIndex); void scene.travel(s.stationIndex, true); } void board(); }
  }
  /** Hands a link to the phone's own share sheet, or copies it. */
  async function send(id = '') {
    const m = moodById(id), url = new URL(m ? `ride/${m.id}/` : './', location.origin + location.pathname).href, text = m ? `${m.name}. I kept you a window seat on a train.` : 'A window seat on an Indian train. Free, just look out.';
    if (matchMedia('(pointer: coarse)').matches && navigator.share) { try { await navigator.share({ title: 'Monsoon Window', text, url }); } catch { /* changed their mind */ } return; }
    void copy(url, 'Link copied. Send it to anyone: it is free and needs no account.');
  }
  let offer: (Event & { prompt(): Promise<unknown> }) | null = null; const offerButton = (on: boolean) => { const b = document.getElementById('o-install'); if (b) b.hidden = !on; };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as typeof offer; offerButton(true); }); addEventListener('appinstalled', () => { offer = null; offerButton(false); });
  const shed = new TrainShed(() => { const s = store.getState(), r = routeOf(s.stationIndex); return { chosen: s.train, own: r.train, route: r.id }; }, (id: TrainId | '') => { store.setState({ train: id }); showToast(`You are on the ${trainOf(trainFor(store.getState())).name}`); });
  const copy = async (url: string, said: string) => { try { await navigator.clipboard.writeText(url); showToast(said, 5000); } catch { prompt('Copy this link', url); } };
  function inviteFriend() {
    const s = store.getState(), going = s.phase !== 'station', departs = going ? Date.now() - (s.timerDurationMinutes * 60 - s.timerRemainingSeconds) * 1000 : s.departsIn ? Date.now() + s.departsIn * 1000 : Date.now() + 180000;
    void copy(`${createShareableUrl({ ...s, byClock: false, speed: 'cruising', openEnded: false })}&j=${writeInvite({ station: s.stationIndex, minutes: s.timerDurationMinutes, departs })}`, going ? 'Invitation copied. They will join you on this train.' : 'Invitation copied. The train leaves in three minutes.');
    if (!going && !s.departsIn) { store.setState({ openEnded: false }); waitFor(departs); }
  }
  function cycleTime() {
    const s = store.getState(); if (s.byClock) { store.cycleTime(); return; }
    if (s.time === 'night') store.setState({ byClock: true, time: lightAt(new Date()) }); else store.cycleTime(); if (store.getState().byClock) showToast('The light now follows your own clock.');
  }
  setInterval(() => { const s = store.getState(), t = lightAt(new Date()); if (s.byClock && s.time !== t) store.setState({ time: t }); }, 30000);
  const TELL = 'monsoon-window.tell';
  async function notify(on: boolean) {
    if (on && (await Notification.requestPermission()) !== 'granted') { showToast('Your browser is blocking notifications for this page.'); on = false; }
    tellMe = on; const box = document.getElementById('notify') as HTMLInputElement | null; if (box) box.checked = on; try { localStorage.setItem(TELL, on ? '1' : ''); } catch { /* private window */ }
  }

  const controls = new Controls(store, {
    board: () => void board(),
    stopAtNext: () => { timer.pause(); askToStop(); },
    pullChain,
    toggleLamp: () => { void sound(); scene.pullLamp(); audio.playPullClick(); store.toggleLamp(); },
    cycleWindow: () => { void sound(); audio.sash(); store.cycleWindow(); },
    sip: () => { void sound(); if (scene.chaiFill <= 0.05) { if (store.getState().phase === 'station') { poured = false; scene.halt = Math.max(scene.halt, 13); audio.callChai(store.getState().stationIndex); } else showToast('The glass is empty. The chai seller is at the next station.'); return; } audio.sip(); scene.chaiFill = Math.max(0, scene.chaiFill - 0.2); },
    horn: () => { void sound().then(() => audio.horn()); },
    goTo, clock: () => store.setState({ byClock: true, time: lightAt(new Date()) }),
    toggleRadio, openBook: () => book.show(), lean: () => lean(), zen: () => { if (!zen.close()) setZen(); }, mood: (id) => startMood(id), send: () => void send(gift?.id), decline, install: () => { void offer?.prompt(); offer = null; offerButton(false); }, trains: () => shed.show(), takeSeat, notify: (on) => void notify(on), cycleTime, departures: () => departures.show(), invite: inviteFriend,
    share: () => void copy(createShareableUrl({ ...store.getState(), byClock: false }), 'Link copied. It opens at this station, with your weather and timer.'),
    postcard: () => { const s = store.getState(), i = s.stationIndex; scene.render(0, s); audio.shutter(); postcard.show(scene.canvas, scene.windowOnCanvas(), i, s.phase === 'station' ? null : `${STATIONS[i].name} to ${STATIONS[nextIndex()].name}`, { dawn: 'dawn', day: 'afternoon', dusk: 'dusk', night: 'night' }[s.time]); },
  });
  const light = document.getElementById('light') as HTMLInputElement; light.checked = kept(LIGHT); light.addEventListener('change', () => { keep(LIGHT, light.checked ? '1' : ''); scene.setLight(light.checked); });
  try { if ('Notification' in window && Notification.permission === 'granted' && localStorage.getItem(TELL)) { tellMe = true; const box = document.getElementById('notify') as HTMLInputElement | null; if (box) box.checked = true; } } catch { /* private window */ }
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
    audio.updateState(s); scene.setTrain(trainFor(s)); if (s.zen) return;
    const h = serializePreset(s), all = h + s.byClock + JSON.stringify(s.mix); if (all === hash) return; hash = all;
    clearTimeout(saving); saving = window.setTimeout(() => { try { localStorage.setItem(TASTE_KEY, JSON.stringify({ look: h, mix: s.mix, byClock: s.byClock })); } catch { /* private window */ } try { history.replaceState(null, '', h); } catch { /* sandboxed frame */ } }, 250);
  });
  window.addEventListener('hashchange', () => {
    const sent = readMood(location.hash); if (sent) { startMood(sent.id); return; }
    const p = deserializePreset(location.hash); if (!Object.keys(p).length) return; if (p.byClock) p.time = lightAt(new Date()); else if (p.time) p.byClock = false;
    if (store.getState().phase !== 'station') { delete p.timerDurationMinutes; delete p.timerRemainingSeconds; delete p.speed; } else if (p.speed === 'idle') p.speed = 'cruising';
    const to = p.stationIndex; delete p.stationIndex; if (to !== undefined && to < STATIONS.length && to !== store.getState().stationIndex) goTo(to);
    if (p.rain) p.rain = weatherAt(store.getState().stationIndex, p.rain); store.setState(p);
  });

  let topUp = false; audio.meet = scene.meet;
  function advance(dt: number) {
    roam(dt); const s = store.getState(); if (s.phase === 'station') { line.v = 0; if (!poured && scene.halt > 13) { poured = true; if (scene.chaiFill < 0.95) { audio.pour(); topUp = true; } } if (topUp) { scene.chaiFill = Math.min(1, scene.chaiFill + dt * 0.45); if (scene.chaiFill >= 1) topUp = false; } return; }
    if (s.speed !== 'idle' && !s.reducedMotion && (!s.zen || scene.meet.x !== null) && scene.meet.step(dt, line)) audio.meetHorn();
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
  then = performance.now();
  const step = (now: number) => { const dt = Math.max(0, Math.min(120, (now - then) / 1000)); then = now; advance(dt); return Math.min(dt, 0.1); };
  const frame = (now: number) => { if (!zen.asleep && scene.due(now)) scene.frame(now, step(now), store.getState()); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  // Frames stop in a background tab, but the train must not.
  setInterval(() => { if (!zen.asleep && (document.hidden || performance.now() - then > 900)) step(performance.now()); }, 500);

  const t = tally(rides, Date.now()), here = STATIONS[store.getState().stationIndex], tour = new URLSearchParams(location.search).get('mode') === 'showcase';
  const q = joining && whereIs(joining, Date.now());
  if (gift && !tour) { scene.lean = scene.leanTo = 1; controls.welcome(`${gift.name}. ${gift.say}.`, true, 'Take the window seat'); }
  else if (joining && q && !tour) { scene.lean = scene.leanTo = 1; const to = STATIONS[nextIndex()].name, m = Math.round(q.seconds / 60); controls.welcome(q.state === 'gone' ? `The train you were invited on has come in at ${to}. Another is standing at ${here.name}.` : q.state === 'waiting' ? `Someone has kept you a seat on the ${joining.minutes} minute train from ${here.name} to ${to}. It leaves in ${m < 1 ? 'under a minute' : m === 1 ? 'a minute' : `${m} minutes`}.` : `Someone has kept you a seat on the train from ${here.name} to ${to}. It left ${m < 1 ? 'just now' : m === 1 ? 'a minute ago' : `${m} minutes ago`}, and you can still catch it.`, true, q.state === 'gone' ? 'Take your seat' : 'Join them'); }
  else if (!tour) { scene.lean = scene.leanTo = 1; if (t.rides || preset.stationIndex !== undefined) controls.welcome(t.rides && preset.stationIndex === undefined ? `Welcome back. Your train is standing at ${here.name}${t.minutes ? `, ${describeMinutes(t.minutes)} into your journey` : ''}.` : `${routeOf(preset.stationIndex ?? 0).name}. Your seat is at ${here.name}. Choose how long to work, and the train arrives when your time is up.`, true, `${t.rides && preset.stationIndex === undefined ? 'Continue' : 'Start'} from ${here.name}`, preset.stationIndex === undefined ? 'Or go somewhere else' : ''); else controls.welcome('Take a window seat on an Indian train. Rest your eyes, or work until the next station.', true, '', 'Where would you like to go?'); }
  // The first picture can take a slow machine a few seconds. Open on the view, never on black.
  for (let i = 0; i < 250 && !scene.shown && !document.hidden; i++) await new Promise((r) => setTimeout(r, 40));
  document.body.classList.add('ready');
  if (tour) showcase();
  /** Hands-free tour for demos: rides on its own until someone touches it. */
  function showcase() {
    store.setState({ openEnded: true }); void board();
    const looks: [TimeOfDay, WindowState, boolean][] = [['dawn', 'open', false], ['day', 'half', false], ['dusk', 'closed', true], ['night', 'closed', true], ['night', 'open', false], ['day', 'open', false], ['day', 'closed', false]];
    let i = 0; const id = setInterval(() => { const [time, w, lamp] = looks[i++ % looks.length]; store.setState({ time, window: w, lamp: lamp ? 'on' : 'off' }); }, 11000);
    const stop = () => { clearInterval(id); void sound(); }; addEventListener('pointerdown', stop, { once: true }); addEventListener('keydown', stop, { once: true });
  }
  if (import.meta.env.DEV) Object.assign(window, { __mw: { store, line, scene, askToStop, BRAKE, audio, rides: () => rides, takeSeat, goTo, setZen, zen, startMood, MOODS, ROAM } });
  else if (!import.meta.env.VITE_PREVIEW && 'serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}

start().catch((err) => {
  console.error(err);
  document.getElementById('app')!.innerHTML = '<p class="fail">This browser could not draw the scene. Turn on hardware acceleration in its settings, or open the page in a current version of Chrome, Edge, Firefox or Safari.</p>';
});
