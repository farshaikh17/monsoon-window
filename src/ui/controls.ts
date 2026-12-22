import type { Store } from '../state';
import type { CompartmentState } from '../types';
import type { Layout } from '../graphics/room';
import { STATIONS, nextStationIndex } from '../journey/stations';
import { createShareableUrl } from '../preset';
import { formatTime } from './timer';
import { showToast } from './toast';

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
  takeSeat: () => void;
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
  help: icon('M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17.5v.1'),
};
const TIME = { dawn: 'Dawn', day: 'Afternoon', dusk: 'Dusk', night: 'Night' };
const RAIN = { easing: 'Easing off', steady: 'Steady rain', downpour: 'Downpour' };
const WINDOW = { closed: 'Closed', half: 'Half open', open: 'Open' };
const SPEED = { idle: 'Halted', cruising: 'Cruising', express: 'Express' };
const DURATIONS = [15, 25, 45, 60];

export class Controls {
  private $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  private last: Partial<CompartmentState> = {};
  private quiet = 0;

  constructor(private store: Store, private act: Actions) {
    const ui = document.createElement('div'); ui.id = 'ui';
    ui.innerHTML = `
      <div id="hots">
      <button class="hot" id="hot-lamp" data-tip="Lamp"></button>
      <button class="hot" id="hot-chain" data-tip="Pull to stop the train"></button>
      <button class="hot" id="hot-chai" data-tip="Take a sip" aria-label="Take a sip of chai"></button>
      <button class="hot" id="hot-radio" data-tip="Radio"></button>
      <button class="hot" id="hot-book" data-tip="Ticket book" aria-label="Open the ticket book"></button>
      </div>
      <section id="opening" aria-label="Welcome">
        <h1>Monsoon Window</h1>
        <p id="welcome"></p>
        <button id="seat" class="go">Take your seat</button>
        <small>Best with headphones</small>
      </section>
      <main id="dock">
        <section id="at-station">
          <div class="intro"><h2 id="title"></h2><p id="lead"></p></div>
          <div class="ticket">
            <input id="task" type="text" maxlength="60" autocomplete="off" placeholder="What is this ride for?" aria-label="What is this ride for? Printed on your ticket." />
            <div class="pick" role="radiogroup" aria-label="How long to focus">
              ${DURATIONS.map((m) => `<button role="radio" data-min="${m}">${m} min</button>`).join('')}
              <button role="radio" data-min="0">No timer</button>
              <button role="radio" id="own" hidden></button>
            </div>
            <button id="board" class="go"></button>
          </div>
        </section>
        <section id="on-board" hidden>
          <div class="clock"><span id="left" role="timer"></span><p id="heading"></p></div>
          <button id="stop" class="plain">Get off at the next station</button>
        </section>
        <div id="line" role="img"><i id="run"></i>${STATIONS.map((s, i) => `<b style="left:${(i / (STATIONS.length - 1)) * 100}%" data-i="${i}"><span>${s.name}</span></b>`).join('')}<em id="train"></em></div>
        <nav aria-label="Compartment controls">
          <button id="c-window">${ICONS.window}<span></span></button>
          <button id="c-lamp">${ICONS.lamp}<span></span></button>
          <button id="c-time">${ICONS.time}<span></span></button>
          <button id="c-rain">${ICONS.rain}<span></span></button>
          <button id="c-speed">${ICONS.speed}<span></span></button>
          <button id="c-radio">${ICONS.radio}<span></span></button>
          <span class="sound"><button id="c-sound" aria-haspopup="true" aria-expanded="false" aria-controls="mixer"></button>
            <div id="mixer" hidden role="group" aria-label="Sound levels">
              ${[['volume', 'Volume'], ['m-rain', 'Rain'], ['m-train', 'Train'], ['m-music', 'Radio']].map(([id, n]) => `<label>${n}<input id="${id}" type="range" min="0" max="100" /></label>`).join('')}
              <button id="c-mute" class="plain"></button>
            </div></span>
          <button id="c-lean">${ICONS.lean}<span></span></button>
          <button id="c-book" aria-label="Ticket book">${ICONS.book}<span>Tickets</span></button>
          ${import.meta.env.VITE_PREVIEW ? '' : `<button id="c-share" aria-label="Share this view">${ICONS.share}<span>Share</span></button>`}
          <button id="c-help" aria-label="Help and shortcuts">${ICONS.help}<span>Help</span></button>
        </nav>
      </main>`;
    document.body.appendChild(ui);
    const help = document.createElement('dialog'); help.id = 'help'; help.setAttribute('aria-labelledby', 'help-h');
    help.innerHTML = `
      <h2 id="help-h">Your compartment</h2>
      <p>Choose a time and board. The train reaches the next station when your time is up. There are ${STATIONS.length} stations between ${STATIONS[0].name} and ${STATIONS[STATIONS.length - 1].name}, and your place is kept on this device.</p>
      <ul>
        <li>Drag on the fogged glass to draw. It mists over again after a while.</li>
        <li>Slide the window by its metal rail.</li>
        <li>Pull the red chain to stop the train and pause your timer. Pull again to go on.</li>
        <li>Tap the chai to take a sip. The glass is filled at every station.</li>
        <li>Tap the radio for music. It plays a different raga at dawn, by day, at dusk and at night.</li>
        <li>Every ride earns a ticket, stamped where you get off. They are kept in the blue book.</li>
      </ul>
      <dl>${[['W', 'Window'], ['L', 'Lamp'], ['D', 'Time of day'], ['P', 'Rain'], ['S', 'Speed'], ['T', 'Radio'], ['V', 'Lean in'], ['B', 'Ticket book'], ['Space', 'Pull the chain'], ['H', 'Horn'], ['M', 'Mute'], ['R', 'Still view'], ['F', 'Hide the controls']].map(([k, v]) => `<div><dt><kbd>${k}</kbd></dt><dd>${v}</dd></div>`).join('')}</dl>
      <label class="check"><input type="checkbox" id="still" /> Still view: no moving scenery or lightning</label>
      <form method="dialog"><button class="go">Close</button></form>`;
    document.body.appendChild(help);
    this.bind(help as HTMLDialogElement);
    this.render(store.getState());
    store.subscribe((s) => this.render(s));
  }

  private bind(help: HTMLDialogElement) {
    const on = (id: string, fn: () => void) => this.$(id).addEventListener('click', fn), s = this.store;
    on('hot-lamp', this.act.toggleLamp); on('c-lamp', this.act.toggleLamp); on('hot-chain', this.act.pullChain); on('hot-chai', this.act.sip); on('hot-radio', this.act.toggleRadio); on('c-radio', this.act.toggleRadio); on('hot-book', this.act.openBook); on('c-book', this.act.openBook); on('c-lean', this.act.lean); on('c-rain', () => this.cycleRain()); on('seat', this.act.takeSeat);
    on('c-window', this.act.cycleWindow); on('c-time', () => s.cycleTime()); on('c-speed', () => this.cycleSpeed()); on('c-mute', () => s.toggleMute());
    on('board', this.act.board); on('stop', this.act.stopAtNext); on('c-help', () => help.showModal()); this.$('c-share')?.addEventListener('click', () => void this.share());
    help.addEventListener('click', (e) => { if (e.target === help) help.close(); });
    const mixer = this.$('mixer'), knob = this.$('c-sound'), openMixer = (o: boolean) => { mixer.hidden = !o; knob.setAttribute('aria-expanded', `${o}`); };
    knob.addEventListener('click', () => openMixer(mixer.hidden)); mixer.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); openMixer(false); knob.focus(); } });
    window.addEventListener('pointerdown', (e) => { if (!(e.target as HTMLElement).closest('.sound')) openMixer(false); });
    for (const part of ['rain', 'train', 'music'] as const) this.$<HTMLInputElement>(`m-${part}`).addEventListener('input', (e) => s.setState({ mix: { ...s.getState().mix, [part]: +(e.target as HTMLInputElement).value / 100 } }));
    const task = this.$<HTMLInputElement>('task'); task.addEventListener('input', () => s.setState({ task: task.value })); task.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.act.board(); });
    this.$<HTMLInputElement>('volume').addEventListener('input', (e) => { s.setState({ volume: +(e.target as HTMLInputElement).value / 100, muted: false }); });
    this.$<HTMLInputElement>('still').addEventListener('change', (e) => s.setReducedMotion((e.target as HTMLInputElement).checked));
    const picks = [...document.querySelectorAll<HTMLButtonElement>('.pick button')];
    const pick = (b: HTMLButtonElement) => { const m = +b.dataset.min!; if (m) s.setTimerDuration(m); s.setState({ openEnded: m === 0 }); };
    picks.forEach((b, i) => { b.addEventListener('click', () => pick(b)); b.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (d) { e.preventDefault(); const n = picks[(i + d + picks.length) % picks.length]; pick(n); n.focus(); } }); });
    window.addEventListener('keydown', (e) => {
      const el = e.target as HTMLElement; if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || document.querySelector('dialog[open]') || document.body.classList.contains('opening') || (el instanceof HTMLInputElement && el.type !== 'range')) return;
      const key = e.key.toLowerCase();
      if (key === ' ') { if (el.closest('button')) return; e.preventDefault(); this.act.pullChain(); }
      else if (key === 'w') this.act.cycleWindow(); else if (key === 'l') this.act.toggleLamp(); else if (key === 'd') s.cycleTime(); else if (key === 's') this.cycleSpeed();
      else if (key === 'm') s.toggleMute(); else if (key === 'h') this.act.horn(); else if (key === 't') this.act.toggleRadio(); else if (key === 'v') this.act.lean(); else if (key === 'b') this.act.openBook(); else if (key === 'p') this.cycleRain(); else if (key === 'r') s.toggleReducedMotion(); else if (key === '?') help.showModal();
      else if (key === 'f') { const z = document.body.classList.toggle('zen'); showToast(z ? 'Controls hidden. Press F or Esc to bring them back.' : 'Controls are back'); }
      else if (key === 'escape') { if (document.body.classList.contains('leaning')) this.act.lean(); document.body.classList.remove('zen'); }
    });
    // While riding, the panel steps back until the passenger moves.
    const wake = () => { document.body.classList.remove('settled'); clearTimeout(this.quiet); this.quiet = window.setTimeout(() => { if (this.store.getState().phase !== 'station' && !document.querySelector('#dock :focus-visible, #mixer:not([hidden])')) document.body.classList.add('settled'); }, 6000); };
    for (const t of ['pointermove', 'pointerdown', 'keydown', 'focusin']) window.addEventListener(t, wake, { passive: true });
    wake();
  }

  private cycleRain() { const next = { easing: 'steady', steady: 'downpour', downpour: 'easing' } as const; this.store.setState({ rain: next[this.store.getState().rain] }); }

  private cycleSpeed() {
    const s = this.store.getState();
    if (s.phase === 'station') this.store.setSpeed(s.speed === 'express' ? 'cruising' : 'express');
    else if (s.speed === 'idle') this.act.pullChain();
    else this.store.setSpeed(s.speed === 'cruising' ? 'express' : 'cruising');
  }

  private async share() {
    const url = createShareableUrl(this.store.getState());
    try { await navigator.clipboard.writeText(url); showToast('Link copied. It opens with your window, lamp, light and timer.'); }
    catch { showToast('Copying is blocked here. The address bar already holds this view.'); }
  }

  /** Keeps the touchable things over their pictures while the viewer leans in. */
  view(v: { x: number; y: number; z: number }, l: Layout) { this.$('hots').style.transform = `translate(${l.w / 2 - v.x * v.z}px, ${l.h / 2 - v.y * v.z}px) scale(${v.z})`; }

  welcome(text: string, on: boolean) { this.$('welcome').textContent = text; document.body.classList.toggle('opening', on); this.$('opening').hidden = !on; this.$('dock').inert = this.$('hots').inert = on; if (on) this.$('seat').focus({ preventScroll: true }); }

  place(l: Layout) {
    const put = (id: string, x: number, y: number, w: number, h: number) => { const st = this.$(id).style; st.left = `${x}px`; st.top = `${y}px`; st.width = `${w}px`; st.height = `${h}px`; };
    put('hot-lamp', l.lamp.x, l.lamp.y, l.lamp.w, l.lamp.h); put('hot-chain', l.chain.x, l.chain.y, l.chain.w, l.chain.h); put('hot-chai', l.chai.x - 6, l.chai.y, l.chai.w + 12, l.chai.h);
    put('hot-radio', l.radio.x, l.radio.y, l.radio.w, l.radio.h); put('hot-book', l.diary.x, l.diary.y, l.diary.w, l.diary.h);
    this.$('dock').style.height = `${l.dock}px`;
  }

  leaning(on: boolean) { document.body.classList.toggle('leaning', on); const b = this.$('c-lean'); b.querySelector('span')!.textContent = on ? 'Sit back' : 'Lean in'; b.setAttribute('aria-label', on ? 'Sit back' : 'Lean in to the window'); }

  /** Where the train is along the leg, 0 to 1, for the line map. */
  progress(s: CompartmentState): number {
    if (s.phase === 'station') return 0; if (s.phase === 'arriving') return 0.97;
    return s.openEnded ? 0.5 : 0.95 * (1 - s.timerRemainingSeconds / (s.timerDurationMinutes * 60));
  }

  private render(s: CompartmentState) {
    const p = this.last, here = STATIONS[s.stationIndex], next = STATIONS[nextStationIndex(s.stationIndex)], end = s.stationIndex === STATIONS.length - 1;
    const text = (id: string, v: string) => { const e = this.$(id); if (e.textContent !== v) e.textContent = v; };
    const label = (id: string, v: string, name: string) => { this.$(id).querySelector('span')!.textContent = v; this.$(id).setAttribute('aria-label', `${name}: ${v}`); };
    document.body.dataset.phase = s.phase; document.body.dataset.time = s.time;
    this.$('at-station').hidden = s.phase !== 'station'; this.$('on-board').hidden = s.phase === 'station';
    if (s.phase === 'station') {
      const halt = s.haltSeconds > 0;
      text('title', halt ? `Break ${formatTime(s.haltSeconds)}` : end ? 'Madgaon, end of the line' : here.name);
      text('lead', here.note);
      text('board', `Board for ${next.name}`);
      const own = this.$('own'); if (!DURATIONS.includes(s.timerDurationMinutes)) { own.dataset.min = `${s.timerDurationMinutes}`; own.textContent = `${s.timerDurationMinutes} min`; } else if (!own.dataset.min) own.dataset.min = '25';
      document.querySelectorAll<HTMLElement>('.pick button').forEach((b) => { const v = +b.dataset.min!, c = s.openEnded ? v === 0 : v === s.timerDurationMinutes; b.hidden = b.id === 'own' && DURATIONS.includes(v); b.setAttribute('aria-checked', `${c}`); b.tabIndex = c ? 0 : -1; });
      if (!document.querySelector('.pick [aria-checked=true]')) document.querySelector<HTMLElement>('.pick button')!.tabIndex = 0;
    } else {
      text('left', s.openEnded ? `To ${next.name}` : formatTime(s.timerRemainingSeconds));
      text('heading', s.phase === 'arriving' ? `Arriving at ${next.name}` : s.stopRequested ? `Next stop, ${next.name}` : s.speed === 'idle' ? 'Stopped. Pull the chain to go on.' : s.task ? s.task : s.openEnded ? 'Riding without a timer' : `${here.name} to ${next.name}`);
      this.$('stop').hidden = s.phase === 'arriving' || s.stopRequested;
    }
    label('c-window', WINDOW[s.window], 'Window'); label('c-lamp', s.lamp === 'on' ? 'Lamp on' : 'Lamp off', 'Lamp'); label('c-time', TIME[s.time], 'Time of day'); label('c-speed', SPEED[s.speed], 'Speed'); label('c-rain', RAIN[s.rain], 'Rain'); label('c-radio', s.radio ? 'Radio on' : 'Radio off', 'Radio');
    this.$('hot-radio').setAttribute('aria-label', s.radio ? 'Turn the radio off' : 'Turn the radio on'); this.$('hot-radio').dataset.tip = s.radio ? 'Radio off' : 'Radio on';
    const task = this.$<HTMLInputElement>('task'); if (task.value !== s.task) task.value = s.task;
    this.$('hot-lamp').setAttribute('aria-label', s.lamp === 'on' ? 'Turn the lamp off' : 'Turn the lamp on');
    this.$('left').classList.toggle('words', s.openEnded);
    const halted = s.phase === 'riding' && s.speed === 'idle'; this.$('hot-chain').setAttribute('aria-label', halted ? 'Pull the chain to go on' : 'Pull the chain to stop the train'); this.$('hot-chain').dataset.tip = halted ? 'Pull to go on' : 'Pull to stop the train';
    if (p.muted !== s.muted) { this.$('c-sound').innerHTML = `${s.muted ? ICONS.muted : ICONS.sound}<span>${s.muted ? 'Muted' : 'Sound'}</span>`; this.$('c-sound').setAttribute('aria-label', s.muted ? 'Sound levels, muted' : 'Sound levels'); this.$('c-mute').textContent = s.muted ? 'Turn sound on' : 'Mute everything'; }
    this.$<HTMLInputElement>('volume').value = `${Math.round(s.volume * 100)}`; this.$<HTMLInputElement>('still').checked = s.reducedMotion;
    for (const part of ['rain', 'train', 'music'] as const) this.$<HTMLInputElement>(`m-${part}`).value = `${Math.round(s.mix[part] * 100)}`;
    const n = STATIONS.length - 1, at = end && s.phase !== 'station' ? 100 * (1 - this.progress(s)) : ((s.stationIndex + this.progress(s)) / n) * 100;
    this.$('train').style.left = this.$('run').style.width = `${at}%`;
    if (p.stationIndex !== s.stationIndex || p.phase !== s.phase) {
      document.querySelectorAll<HTMLElement>('#line b').forEach((b) => { const i = +b.dataset.i!; b.className = i <= s.stationIndex ? 'past' : ''; b.classList.toggle('mark', i === s.stationIndex || i === nextStationIndex(s.stationIndex)); });
      this.$('line').setAttribute('aria-label', `Station ${s.stationIndex + 1} of ${STATIONS.length}: ${here.name}. Next: ${next.name}.`);
    }
    document.title = s.phase === 'station' ? (s.haltSeconds ? `Break ${formatTime(s.haltSeconds)}` : 'Monsoon Window') : s.openEnded ? `To ${next.name}` : `${formatTime(s.timerRemainingSeconds)} to ${next.name}`;
    this.last = s;
  }
}
