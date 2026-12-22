import type { Store } from '../state';
import type { CompartmentState, RainLevel, TimeOfDay } from '../types';
import type { Layout } from '../graphics/room';
import { ROUTES, STATIONS, nextStationIndex, routeOf } from '../journey/stations';
import { formatTime } from './timer';
import { showToast } from './toast';
import { Guide, guided } from './guide';
import konkan from '../assets/konkan.webp';
import nilgiri from '../assets/nilgiri.webp';
import pamban from '../assets/pamban.webp';
import desert from '../assets/desert.webp';
import kashmir from '../assets/kashmir.webp';
import rajdhani from '../assets/rajdhani.webp';
import ganga from '../assets/ganga.webp';
import darjeeling from '../assets/darjeeling.webp';
import deccan from '../assets/deccan.webp';
import { moodCards } from './zen';
import { trainFor, trainOf } from '../journey/trains';
import { dress } from './trains';

export interface Actions {
  board: () => void;
  stopAtNext: () => void;
  pullChain: () => void;
  toggleLamp: () => void;
  cycleWindow: () => void;
  sip: () => void;
  horn: () => void;
  toggleRadio: () => void;
  openBook: () => void;
  lean: () => void;
  zen: () => void;
  mood: (id: string) => void;
  send: () => void;
  decline: () => void;
  install: () => void;
  trains: () => void;
  takeSeat: () => void;
  goTo: (station: number) => void;
  clock: () => void;
  departures: () => void;
  postcard: () => void;
  share: () => void;
  invite: () => void;
  notify: (on: boolean) => void;
  cycleTime: () => void;
}

const icon = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = {
  window: icon('M4 4h16v16H4zM4 12h16M10 15h4'),
  lamp: icon('M12 3v4M6 14c0-4 2-7 6-7s6 3 6 7zM10 17a2 2 0 0 0 4 0'),
  time: icon('M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'),
  speed: icon('M4 17a8 8 0 1 1 16 0M12 17l4-6'),
  sound: icon('M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11'),
  muted: icon('M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6'),
  rain: icon('M7 15a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.5 1A3.5 3.5 0 0 1 17 15zM8 18l-1 3M12.5 18l-1 3M17 18l-1 3'),
  radio: icon('M4 9h16v11H4zM6 9l11-5M8.5 12a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM14 13h3M14 16h3'),
  book: icon('M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6'),
  lean: icon('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'),
  share: icon('M9 14l6-6M11 6l2-2a4 4 0 0 1 6 6l-2 2M13 18l-2 2a4 4 0 0 1-6-6l2-2'),
  camera: icon('M4 8h4l1.500-3h5L16 8h4v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z'),
  map: icon('M9 4L4 6v14l5-2 6 2 5-2V4l-5 2zM9 4v14M15 6v14'),
  more: icon('M5 12h.1M12 12h.1M19 12h.1'),
  zen: icon('M12 21c-5 0-8-3-9-7 3 0 5 .5 7 2-2-3-2-7 2-12 4 5 4 9 2 12 2-1.500 4-2 7-2-1 4-4 7-9 7z'),
  train: icon('M6 4h12a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM4 11h16M8 14.500h.1M16 14.500h.1M8 18l-2 3M16 18l2 3'),
  help: icon('M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17.5v.1'),
};
const TIME = { dawn: 'Dawn', day: 'Afternoon', dusk: 'Dusk', night: 'Night' };
export const WEATHER: Record<RainLevel, string> = { easing: 'Light rain', steady: 'Steady rain', downpour: 'Downpour', clear: 'Clear sky', fog: 'Fog', snow: 'Snowfall', bright: 'Sun on snow', dust: 'Dust storm' };
/** In the order people meet them; the railways themselves keep their own. */
const ORDER = ['konkan', 'rajdhani', 'kashmir', 'darjeeling', 'ganga', 'desert', 'deccan', 'pamban', 'nilgiri'];
export const PLACES: Record<string, [picture: string, name: string, say: string]> = {
  konkan: [konkan, 'Konkan coast', 'Rain, palms and paddy'], nilgiri: [nilgiri, 'Nilgiri hills', 'Tea gardens in the mist'], pamban: [pamban, 'Pamban bridge', 'A train across the sea'],
  desert: [desert, 'Rajasthan', 'Dunes, camels, gold forts'], kashmir: [kashmir, 'Kashmir', 'Snow peaks and lakes'],
  rajdhani: [rajdhani, 'Delhi to Mumbai', 'The Rajdhani, past mustard fields'], ganga: [ganga, 'Howrah to Delhi', 'Varanasi and the Ganga'], darjeeling: [darjeeling, 'Darjeeling', 'The toy train and the snows'], deccan: [deccan, 'Mumbai to Pune', 'The Deccan Queen climbs the ghats'],
};
const WINDOW = { closed: 'Window shut', half: 'Window half open', open: 'Window open' };
const SPEED = { idle: 'Train stopped', cruising: 'Normal speed', express: 'Express speed' };
const DURATIONS = [15, 25, 45, 60];

export class Controls {
  private $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  private last: Partial<CompartmentState> = {};
  private quiet = 0;
  private drawn = ''; private dressed = ''; private skyFor = '';

  constructor(private store: Store, private act: Actions) {
    const ui = document.createElement('div'); ui.id = 'ui';
    ui.innerHTML = `
      <div id="hots">
      <button class="hot" id="hot-lamp" data-tip="Lamp"></button>
      <button class="hot" id="hot-chain" data-tip="Pull to stop the train"></button>
      <button class="hot" id="hot-chai" data-tip="Take a sip" aria-label="Take a sip of chai"></button>
      <button class="hot" id="hot-radio" data-tip="Radio"></button>
      <button class="hot" id="hot-train" data-tip="Change train"></button>
      <button class="hot" id="hot-book" data-tip="Ticket book" aria-label="Open the ticket book"></button>
      </div>
      <section id="opening" aria-label="Welcome">
        <h1>Monsoon Window</h1><i lang="hi">खिड़की वाली सीट</i>
        <p id="welcome"></p>
        <button id="seat" class="go">Take your seat</button>
        <button id="more-views" class="plain">See all the journeys</button>
        <div id="choose" role="group" aria-label="What for?"><button data-tab="relax">Relax</button><button data-tab="focus">Focus</button></div>
        <div id="calm"><h2>Tap a view. That is all.</h2><div class="cards moods">${moodCards('data-calm')}</div></div>
        <div id="places"><h2 id="places-h"></h2><div class="cards">${ORDER.map((id) => `<button data-route="${id}"><img src="${PLACES[id][0]}" alt="" width="480" height="300" /><b>${PLACES[id][1]}</b><span>${PLACES[id][2]}</span></button>`).join('')}</div></div>
        <small><span>Best with headphones. Free, with no account.</span>${import.meta.env.VITE_PREVIEW ? '' : '<button id="o-send" class="plain">Send it to someone</button>'}<button id="o-install" class="plain" hidden>Install the app</button></small>
      </section>
      <main id="dock">
        <section id="at-station">
          <div class="intro"><h2 id="title"></h2><p id="lead"></p></div>
          <div class="ticket">
            <input id="task" type="text" maxlength="60" autocomplete="off" placeholder="What will you work on?" aria-label="What will you work on? Printed on your ticket." />
            <div class="pick" role="radiogroup" aria-label="How long to focus">
              ${DURATIONS.map((m) => `<button role="radio" data-min="${m}">${m} min</button>`).join('')}
              <button role="radio" data-min="0">No timer</button>
              <button role="radio" id="own" hidden></button>
            </div>
            <button id="legs" class="plain"></button>
            <button id="board" class="go"></button>
          </div>
        </section>
        <section id="on-board" hidden>
          <div class="clock"><span id="left" role="timer"></span><p id="heading"></p></div>
          <button id="stop" class="plain">Get off at the next station</button>
        </section>
        <div id="line" role="img"><i id="run"></i><em id="train"></em></div>
        <nav aria-label="Compartment controls">
          <span class="holder"><button id="c-sky" aria-haspopup="true" aria-expanded="false" aria-controls="sky-pop">${ICONS.rain}<span>Weather</span></button>
            <div id="sky-pop" class="pop" hidden>
              <div role="group" aria-labelledby="sky-w"><h3 id="sky-w">Weather</h3><div class="chips" id="weathers"></div></div>
              <div role="group" aria-labelledby="sky-l"><h3 id="sky-l">Time of day</h3><div class="chips" id="hours">${(Object.keys(TIME) as TimeOfDay[]).map((t) => `<button data-time="${t}">${TIME[t]}</button>`).join('')}<button data-time="now">Follow my clock</button></div></div>
            </div></span>
          <span class="holder"><button id="c-sound" aria-haspopup="true" aria-expanded="false" aria-controls="mixer"></button>
            <div id="mixer" class="pop" hidden role="group" aria-label="Sound levels">
              ${[['volume', 'Volume'], ['m-rain', 'Weather'], ['m-train', 'Train'], ['m-music', 'Radio'], ['m-voice', 'Voices']].map(([id, n]) => `<label>${n}<input id="${id}" type="range" min="0" max="100" /></label>`).join('')}
              <button id="c-mute" class="plain"></button>
            </div></span>
          <button id="c-zen">${ICONS.zen}<span>Zen</span></button>
          <button id="change" aria-label="Change journey">${ICONS.map}<span>Journeys</span></button>
          <button id="c-help" aria-label="How it works">${ICONS.help}<span><i class="wide">How it works</i><i class="slim">Help</i></span></button>
          <span class="holder"><button id="c-more" aria-haspopup="true" aria-expanded="false" aria-controls="more-pop">${ICONS.more}<span>More</span></button>
            <div id="more-pop" class="pop" hidden role="group" aria-label="More controls">
              <button id="c-lean">${ICONS.lean}<span></span></button>
              <button id="c-train">${ICONS.train}<span>Change train</span></button>
              <button id="c-window">${ICONS.window}<span></span></button>
              <button id="c-lamp">${ICONS.lamp}<span></span></button>
              <button id="c-radio">${ICONS.radio}<span></span></button>
              <button id="c-speed">${ICONS.speed}<span></span></button>
              <button id="c-book">${ICONS.book}<span>Ticket book</span></button>
              <button id="c-photo">${ICONS.camera}<span>Take a postcard</span></button>
              ${import.meta.env.VITE_PREVIEW ? '' : `<button id="c-share">${ICONS.share}<span>Share or ride together</span></button>`}
            </div></span>
        </nav>
      </main>`;
    document.body.appendChild(ui);
    const help = document.createElement('dialog'); help.id = 'help'; help.setAttribute('aria-labelledby', 'help-h');
    help.innerHTML = `
      <h2 id="help-h">How it works</h2>
      <p>Monsoon Window is a focus timer you ride. You have a window seat on an Indian train, and the journey takes as long as you want to work.</p>
      <ol>
        <li><b>Choose a journey.</b> There are ${ROUTES.length}, with ${STATIONS.length} real stations.</li>
        <li><b>Choose a time and board.</b> Then get on with your work.</li>
        <li><b>Arrive.</b> When your time is up the train pulls in, your ticket is stamped, and you get a break.</li>
      </ol>
      <button class="go" id="tour">Show me around</button>
      <h3>Only want some peace?</h3>
      <p>On the first screen choose <b>Relax</b> and tap a view, or press <b>Zen</b> on the bar. Everything goes away except the window. The train looks after itself, station by station, for as long as you like. Move to find the views, the sound, a breathing guide and a sleep timer.</p>
      <h3>Things you can touch</h3>
      <ul>
        <li>Pull the red chain to stop the train and pause your timer. Pull it again to go on.</li>
        <li>Slide the window by its metal rail, and draw on the glass with your finger.</li>
        <li>Tap the lamp, the radio, the glass of chai, or the blue book that keeps your tickets.</li>
        <li>Tap the train’s name plate to ride in another train: Rajdhani, Duronto, Vande Bharat and more.</li>
        <li>Tap “Single ride” to join up to four rides, with breaks between them.</li>
      </ul>
      <h3>Shortcuts</h3>
      <dl>${[['W', 'Window'], ['L', 'Lamp'], ['D', 'Time of day'], ['P', 'Weather'], ['S', 'Speed'], ['T', 'Radio'], ['Z', 'Zen'], ['V', 'Full view'], ['N', 'Change train'], ['B', 'Ticket book'], ['C', 'Postcard'], ['G', 'Change journey'], ['Space', 'Pull the chain'], ['H', 'Horn'], ['M', 'Mute'], ['R', 'Still view'], ['F', 'Hide the controls']].map(([k, v]) => `<div><dt><kbd>${k}</kbd></dt><dd>${v}</dd></div>`).join('')}</dl>
      <label class="check"><input type="checkbox" id="still" /> Still view: no moving scenery or lightning</label>
      <label class="check"><input type="checkbox" id="light" /> Light picture: softer, and easier on this computer</label>
      ${'Notification' in window && !import.meta.env.VITE_PREVIEW ? '<label class="check"><input type="checkbox" id="notify" /> Tell me when the train comes in, even if I am in another tab</label>' : ''}
      <p class="fine">Free for everyone. No account, no advertising, and nothing about you leaves this device. To keep it on an iPhone, tap Share and then Add to Home Screen.</p>
      <form method="dialog"><button class="go">Close</button></form>`;
    document.body.appendChild(help);
    const share = document.createElement('dialog'); share.id = 'share'; share.setAttribute('aria-labelledby', 'share-h');
    share.innerHTML = `<h2 id="share-h">Bring someone along</h2><p id="share-p"></p><div class="row"><button class="go" id="s-ride">Copy the invitation</button><button class="plain" id="s-view">Copy only this view</button></div>`; document.body.appendChild(share);
    share.addEventListener('click', (e) => { if (e.target === share) share.close(); });
    this.bind(help as HTMLDialogElement);
    this.render(store.getState());
    store.subscribe((s) => this.render(s));
  }

  private bind(help: HTMLDialogElement) {
    const on = (id: string, fn: () => void) => this.$(id).addEventListener('click', fn), s = this.store;
    on('hot-lamp', this.act.toggleLamp); on('c-lamp', this.act.toggleLamp); on('hot-chain', this.act.pullChain); on('hot-chai', this.act.sip); on('hot-radio', this.act.toggleRadio); on('c-radio', this.act.toggleRadio); on('hot-book', this.act.openBook); on('c-book', this.act.openBook); on('c-lean', this.act.lean); on('c-zen', this.act.zen); this.$('o-send')?.addEventListener('click', this.act.send); on('o-install', this.act.install); on('more-views', () => { this.act.decline(); this.chooser(this.wasFocus()); }); this.$('choose').addEventListener('click', (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]')?.dataset.tab; if (t) this.chooser(t === 'focus'); }); this.$('calm').addEventListener('click', (e) => { const id = (e.target as HTMLElement).closest<HTMLElement>('[data-calm]')?.dataset.calm; if (id) this.act.mood(id); }); on('c-train', this.act.trains); on('hot-train', this.act.trains); on('seat', this.act.takeSeat);
    on('c-window', this.act.cycleWindow); on('change', this.act.departures); on('c-photo', this.act.postcard); on('legs', () => s.setState({ legs: (s.getState().legs % 4) + 1 }));
    const share = this.$<HTMLDialogElement>('share'); on('s-ride', () => { share.close(); this.act.invite(); }); on('s-view', () => { share.close(); this.act.share(); }); this.$('notify')?.addEventListener('change', (e) => this.act.notify((e.target as HTMLInputElement).checked)); on('c-speed', () => this.cycleSpeed()); on('c-mute', () => s.toggleMute());
    on('board', this.act.board); on('stop', this.act.stopAtNext); on('c-help', () => help.showModal()); this.$('c-share')?.addEventListener('click', () => { const q = s.getState(); this.$('share-p').textContent = q.phase === 'station' ? `The link holds a seat on a ${q.timerDurationMinutes} minute train that leaves ${STATIONS[q.stationIndex].name} in three minutes. Open it anywhere in the world and you both ride past the same fields, and arrive together.` : q.openEnded ? 'You are riding without a timer, so there is no arrival to share. You can still send this view.' : 'The link puts someone in the seat beside you, at this very point on the line. You will arrive together.'; this.$('s-ride').hidden = q.phase !== 'station' && q.openEnded; share.showModal(); });
    help.addEventListener('click', (e) => { if (e.target === help) help.close(); });
    // The little panels above the bar: one open at a time.
    const pops = [...document.querySelectorAll<HTMLElement>('.pop')], knob = (p: HTMLElement) => document.querySelector<HTMLElement>(`[aria-controls=${p.id}]`)!, open = (which: HTMLElement | null) => pops.forEach((p) => { p.hidden = p !== which; knob(p).setAttribute('aria-expanded', `${p === which}`); if (p === which) { p.style.translate = ''; const r = p.getBoundingClientRect(), off = Math.max(0, 10 - r.left) - Math.max(0, r.right - innerWidth + 10); if (off) p.style.translate = `calc(-50% + ${off}px) 0`; } });
    for (const p of pops) { knob(p).addEventListener('click', () => open(p.hidden ? p : null)); p.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); open(null); knob(p).focus(); } }); }
    window.addEventListener('pointerdown', (e) => { if (!(e.target as HTMLElement).closest('.holder')) open(null); });
    for (const id of ['c-lean', 'c-train', 'c-book', 'c-photo', 'c-share']) this.$(id)?.addEventListener('click', () => open(null));
    this.$('sky-pop').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b?.dataset.sky) s.setState({ rain: b.dataset.sky as RainLevel }); else if (b?.dataset.time === 'now') this.act.clock(); else if (b?.dataset.time) s.setState({ time: b.dataset.time as TimeOfDay, byClock: false }); });
    on('tour', () => { help.close(); if (document.body.classList.contains('leaning')) this.act.lean(); this.guide.start(); });
    this.$('places').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-route]'); if (!b) return; const r = ROUTES.find((q) => q.id === b.dataset.route)!; if (routeOf(s.getState().stationIndex) !== r) this.act.goTo(r.first); this.act.takeSeat(); });
    for (const part of ['rain', 'train', 'music', 'voice'] as const) this.$<HTMLInputElement>(`m-${part}`).addEventListener('input', (e) => s.setState({ mix: { ...s.getState().mix, [part]: +(e.target as HTMLInputElement).value / 100 } }));
    const task = this.$<HTMLInputElement>('task'); task.addEventListener('input', () => s.setState({ task: task.value })); task.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.act.board(); });
    this.$<HTMLInputElement>('volume').addEventListener('input', (e) => { s.setState({ volume: +(e.target as HTMLInputElement).value / 100, muted: false }); });
    this.$<HTMLInputElement>('still').addEventListener('change', (e) => s.setReducedMotion((e.target as HTMLInputElement).checked));
    const picks = [...document.querySelectorAll<HTMLButtonElement>('.pick button')];
    const pick = (b: HTMLButtonElement) => { const m = +b.dataset.min!; if (m) s.setTimerDuration(m); s.setState({ openEnded: m === 0 }); };
    picks.forEach((b, i) => { b.addEventListener('click', () => pick(b)); b.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (d) { e.preventDefault(); const n = picks[(i + d + picks.length) % picks.length]; pick(n); n.focus(); } }); });
    window.addEventListener('keydown', (e) => {
      const el = e.target as HTMLElement; if (s.getState().zen) { if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && (e.key === 'Escape' || e.key.toLowerCase() === 'z')) this.act.zen(); return; } if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || document.querySelector('dialog[open]') || document.body.classList.contains('opening') || (el instanceof HTMLInputElement && el.type !== 'range')) return;
      const key = e.key.toLowerCase();
      if (key === ' ') { if (el.closest('button')) return; e.preventDefault(); this.act.pullChain(); }
      else if (key === 'w') this.act.cycleWindow(); else if (key === 'l') this.act.toggleLamp(); else if (key === 'd') this.act.cycleTime(); else if (key === 'c') this.act.postcard(); else if (key === 'g') { if (s.getState().phase === 'station') this.act.departures(); } else if (key === 's') this.cycleSpeed();
      else if (key === 'm') s.toggleMute(); else if (key === 'h') this.act.horn(); else if (key === 't') this.act.toggleRadio(); else if (key === 'v') this.act.lean(); else if (key === 'z') this.act.zen(); else if (key === 'n') this.act.trains(); else if (key === 'b') this.act.openBook(); else if (key === 'p') this.cycleRain(); else if (key === 'r') s.toggleReducedMotion(); else if (key === '?') help.showModal();
      else if (key === 'f') { const z = document.body.classList.toggle('bare'); showToast(z ? 'Controls hidden. Press F or Esc to bring them back.' : 'Controls are back'); }
      else if (key === 'escape') { if (pops.some((q) => !q.hidden)) { open(null); return; } if (document.body.classList.contains('leaning')) this.act.lean(); document.body.classList.remove('bare'); }
    });
    // While riding, the panel steps back until the passenger moves.
    const wake = () => { document.body.classList.remove('settled'); clearTimeout(this.quiet); this.quiet = window.setTimeout(() => { if (this.store.getState().phase !== 'station' && !document.querySelector('#dock :focus-visible, #guide:not([hidden]), .pop:not([hidden])')) document.body.classList.add('settled'); }, 6000); };
    for (const t of ['pointermove', 'pointerdown', 'keydown', 'focusin']) window.addEventListener(t, wake, { passive: true });
    wake();
  }

  focusZen() { this.$('c-zen').focus({ preventScroll: true }); }
  private guide = new Guide();
  /** The walk round, for someone who has not seen it. */
  welcomeAboard() { if (!guided()) this.guide.start(); }

  private cycleRain() { const { stationIndex, rain } = this.store.getState(), { sky } = routeOf(stationIndex), next = sky[(sky.indexOf(rain) + 1) % sky.length]; this.store.setState({ rain: next }); showToast(WEATHER[next]); }

  private cycleSpeed() {
    const s = this.store.getState();
    if (s.phase === 'station') this.store.setSpeed(s.speed === 'express' ? 'cruising' : 'express');
    else if (s.speed === 'idle') this.act.pullChain();
    else this.store.setSpeed(s.speed === 'cruising' ? 'express' : 'cruising');
  }

  /** Keeps the touchable things over their pictures while the viewer leans in. */
  view(v: { x: number; y: number; z: number }, l: Layout) { this.$('hots').style.transform = `translate(${l.w / 2 - v.x * v.z}px, ${l.h / 2 - v.y * v.z}px) scale(${v.z})`; }

  private resume = '';
  private wasFocus() { try { return localStorage.getItem('monsoon-window.for') === 'focus'; } catch { return false; } }
  /** The two ways in: a view to rest your eyes on, or a journey as long as your work. */
  private chooser(focus: boolean) {
    try { localStorage.setItem('monsoon-window.for', focus ? 'focus' : 'relax'); } catch { /* private window */ }
    this.$('opening').classList.remove('gift'); this.$('more-views').hidden = true; this.$('choose').hidden = false; this.$('calm').hidden = focus; this.$('places').hidden = !focus; this.$('seat').hidden = !focus || !this.resume; if (!this.$('places-h').textContent) { this.$('places-h').textContent = 'Where would you like to go?'; this.$('welcome').textContent = 'Take a window seat on an Indian train. Rest your eyes, or work until the next station.'; this.$('seat').hidden = true; }
    this.$('choose').querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', `${(b.dataset.tab === 'focus') === focus}`));
  }
  /** `places` shows the journeys to choose from, under a heading; an invitation has only its own train. */
  welcome(text: string, on: boolean, button = '', places = '') {
    this.$('welcome').textContent = text; this.$('seat').textContent = button; this.$('seat').hidden = !button; this.$('places-h').textContent = places; this.resume = button; if (places) this.chooser(this.wasFocus()); else for (const id of ['choose', 'calm', 'places']) this.$(id).hidden = true; this.$('more-views').hidden = !!places; this.$('opening').classList.toggle('gift', !places);
    document.body.classList.toggle('opening', on); this.$('opening').hidden = !on; this.$('dock').inert = this.$('hots').inert = on; if (on && !this.$('seat').hidden) this.$('seat').focus({ preventScroll: true });
  }

  place(l: Layout) {
    const put = (id: string, x: number, y: number, w: number, h: number) => { const st = this.$(id).style; st.left = `${x}px`; st.top = `${y}px`; st.width = `${w}px`; st.height = `${h}px`; };
    put('hot-lamp', l.lamp.x, l.lamp.y, l.lamp.w, l.lamp.h); put('hot-chain', l.chain.x, l.chain.y, l.chain.w, l.chain.h); put('hot-chai', l.chai.x - 6, l.chai.y, l.chai.w + 12, l.chai.h);
    put('hot-radio', l.radio.x, l.radio.y, l.radio.w, l.radio.h); put('hot-book', l.diary.x, l.diary.y, l.diary.w, l.diary.h); this.$('hot-train').hidden = !l.plate; if (l.plate) put('hot-train', l.plate.x, l.plate.y, l.plate.w, l.plate.h);
    this.$('dock').style.height = `${l.dock}px`;
  }

  leaning(on: boolean) { document.body.classList.toggle('leaning', on); const b = this.$('c-lean'); b.querySelector('span')!.textContent = on ? 'Sit back' : 'Full view'; }

  /** Where the train is along the leg, 0 to 1, for the line map. */
  progress(s: CompartmentState): number {
    if (s.phase === 'station') return 0; if (s.phase === 'arriving') return 0.97;
    return s.openEnded ? 0.5 : 0.95 * (1 - s.timerRemainingSeconds / (s.timerDurationMinutes * 60));
  }

  private render(s: CompartmentState) {
    const p = this.last, here = STATIONS[s.stationIndex], next = STATIONS[nextStationIndex(s.stationIndex)], route = routeOf(s.stationIndex), end = s.stationIndex === route.end - 1;
    const text = (id: string, v: string) => { const e = this.$(id); if (e.textContent !== v) e.textContent = v; };
    const label = (id: string, v: string) => { this.$(id).querySelector('span')!.textContent = v; };
    const riding = trainFor(s); if (this.dressed !== riding) { this.dressed = riding; dress(riding); this.$('hot-train').setAttribute('aria-label', `You are on the ${trainOf(riding).name}. Change train`); }
    if (p.zen !== s.zen) { document.body.classList.toggle('zen', s.zen); this.$('dock').inert = this.$('hots').inert = s.zen || document.body.classList.contains('opening'); }
    document.body.dataset.phase = s.phase; document.body.dataset.time = s.time;
    this.$('at-station').hidden = this.$('change').hidden = s.phase !== 'station'; this.$('on-board').hidden = s.phase === 'station';
    if (s.phase === 'station') {
      const halt = s.haltSeconds > 0;
      text('title', s.departsIn ? `Leaves in ${formatTime(s.departsIn)}` : halt ? `Break ${formatTime(s.haltSeconds)}` : here.name);
      text('lead', s.departsIn ? 'You are both on this train. It goes by itself.' : halt && s.legs > 1 ? `Then on to ${next.name} by itself. ${s.legs - 1 === 1 ? 'One ride' : `${s.legs - 1} rides`} to go.` : end && !/end/i.test(here.note) ? `End of the line. ${here.note}` : here.note);
      text('legs', s.legs === 1 ? 'Single ride' : `${s.legs} rides, with breaks`); this.$('legs').hidden = s.openEnded || halt; this.$('legs').setAttribute('aria-label', `Through ticket: ${s.legs === 1 ? 'one ride' : `${s.legs} rides with breaks between`}. Change.`);
      text('board', s.departsIn || (halt && s.legs > 1) ? 'Leave now' : `Board for ${next.name}`);
      const own = this.$('own'); if (!DURATIONS.includes(s.timerDurationMinutes)) { own.dataset.min = `${s.timerDurationMinutes}`; own.textContent = `${s.timerDurationMinutes} min`; } else if (!own.dataset.min) own.dataset.min = '25';
      document.querySelectorAll<HTMLElement>('.pick button').forEach((b) => { const v = +b.dataset.min!, c = s.openEnded ? v === 0 : v === s.timerDurationMinutes; b.hidden = b.id === 'own' && DURATIONS.includes(v); b.setAttribute('aria-checked', `${c}`); b.tabIndex = c ? 0 : -1; });
      if (!document.querySelector('.pick [aria-checked=true]')) document.querySelector<HTMLElement>('.pick button')!.tabIndex = 0;
    } else {
      text('left', s.openEnded ? `To ${next.name}` : formatTime(s.timerRemainingSeconds));
      text('heading', s.phase === 'arriving' ? `Arriving at ${next.name}` : s.stopRequested ? `Next stop, ${next.name}` : s.speed === 'idle' ? 'Stopped. Pull the red chain to go on.' : s.task ? s.task : s.openEnded ? 'Riding without a timer' : `${here.name} to ${next.name}`);
      this.$('stop').hidden = s.phase === 'arriving' || s.stopRequested;
    }
    label('c-window', WINDOW[s.window]); label('c-lamp', s.lamp === 'on' ? 'Lamp on' : 'Lamp off'); label('c-speed', SPEED[s.speed]); label('c-train', `Train: ${trainOf(riding).name}`); label('c-radio', s.radio ? 'Radio on' : 'Radio off');
    if (this.skyFor !== route.id) { this.skyFor = route.id; this.$('weathers').innerHTML = route.sky.map((w) => `<button data-sky="${w}">${WEATHER[w]}</button>`).join(''); }
    this.$('c-sky').setAttribute('aria-label', `Weather and light: ${WEATHER[s.rain]}, ${TIME[s.time].toLowerCase()}`);
    document.querySelectorAll<HTMLElement>('#weathers button').forEach((b) => b.setAttribute('aria-pressed', `${b.dataset.sky === s.rain}`)); document.querySelectorAll<HTMLElement>('#hours button').forEach((b) => b.setAttribute('aria-pressed', `${s.byClock ? b.dataset.time === 'now' : b.dataset.time === s.time}`));
    if (s.phase !== 'station') this.guide.end();
    this.$('hot-radio').setAttribute('aria-label', s.radio ? 'Turn the radio off' : 'Turn the radio on'); this.$('hot-radio').dataset.tip = s.radio ? 'Radio off' : 'Radio on';
    const task = this.$<HTMLInputElement>('task'); if (task.value !== s.task) task.value = s.task;
    this.$('hot-lamp').setAttribute('aria-label', s.lamp === 'on' ? 'Turn the lamp off' : 'Turn the lamp on');
    this.$('left').classList.toggle('words', s.openEnded);
    const halted = s.phase === 'riding' && s.speed === 'idle'; this.$('hot-chain').setAttribute('aria-label', halted ? 'Pull the chain to go on' : 'Pull the chain to stop the train'); this.$('hot-chain').dataset.tip = halted ? 'Pull to go on' : 'Pull to stop the train';
    if (p.muted !== s.muted) { this.$('c-sound').innerHTML = `${s.muted ? ICONS.muted : ICONS.sound}<span>${s.muted ? 'Muted' : 'Sound'}</span>`; this.$('c-sound').setAttribute('aria-label', s.muted ? 'Sound levels, muted' : 'Sound levels'); this.$('c-mute').textContent = s.muted ? 'Turn sound on' : 'Mute everything'; }
    this.$<HTMLInputElement>('volume').value = `${Math.round(s.volume * 100)}`; this.$<HTMLInputElement>('still').checked = s.reducedMotion;
    for (const part of ['rain', 'train', 'music', 'voice'] as const) this.$<HTMLInputElement>(`m-${part}`).value = `${Math.round(s.mix[part] * 100)}`;
    const n = route.end - route.first - 1, at = end && s.phase !== 'station' ? 100 * (1 - this.progress(s)) : ((s.stationIndex - route.first + this.progress(s)) / n) * 100;
    if (this.drawn !== route.id) {
      this.drawn = route.id; document.querySelectorAll('#line b').forEach((b) => b.remove());
      this.$('train').insertAdjacentHTML('beforebegin', STATIONS.slice(route.first, route.end).map((q, i) => `<b style="left:${(i / n) * 100}%" data-i="${route.first + i}"><span>${q.name}</span></b>`).join('')); p.phase = undefined;
    }
    this.$('train').style.left = this.$('run').style.width = `${at}%`;
    if (p.stationIndex !== s.stationIndex || p.phase !== s.phase) {
      document.querySelectorAll<HTMLElement>('#line b').forEach((b) => { const i = +b.dataset.i!; b.className = i <= s.stationIndex ? 'past' : ''; b.classList.toggle('mark', i === s.stationIndex || i === nextStationIndex(s.stationIndex)); });
      this.$('line').setAttribute('aria-label', `${route.name}, station ${s.stationIndex - route.first + 1} of ${n + 1}: ${here.name}. Next: ${next.name}.`);
    }
    document.title = s.phase === 'station' ? (s.haltSeconds ? `Break ${formatTime(s.haltSeconds)}` : 'Monsoon Window') : s.openEnded ? `To ${next.name}` : `${formatTime(s.timerRemainingSeconds)} to ${next.name}`;
    this.last = s;
  }
}
