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
}

const icon = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = {
  window: icon('M4 4h16v16H4zM4 12h16M10 15h4'),
  lamp: icon('M12 3v4M6 14c0-4 2-7 6-7s6 3 6 7zM10 17a2 2 0 0 0 4 0'),
  time: icon('M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'),
  speed: icon('M4 17a8 8 0 1 1 16 0M12 17l4-6'),
  sound: icon('M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11'),
  muted: icon('M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6'),
  share: icon('M9 14l6-6M11 6l2-2a4 4 0 0 1 6 6l-2 2M13 18l-2 2a4 4 0 0 1-6-6l2-2'),
  help: icon('M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17.5v.1'),
};
const TIME = { day: 'Afternoon', dusk: 'Dusk', night: 'Night' };
const WINDOW = { closed: 'Closed', half: 'Half open', open: 'Open' };
const SPEED = { idle: 'Halted', cruising: 'Steady', express: 'Express' };
const DURATIONS = [15, 25, 45, 60];

export class Controls {
  private $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  private last: Partial<CompartmentState> = {};
  private quiet = 0;

  constructor(private store: Store, private act: Actions) {
    const ui = document.createElement('div'); ui.id = 'ui';
    ui.innerHTML = `
      <button class="hot" id="hot-lamp" data-tip="Lamp"></button>
      <button class="hot" id="hot-chain" data-tip="Pull to stop the train"></button>
      <button class="hot" id="hot-chai" data-tip="Take a sip" aria-label="Take a sip of chai"></button>
      <main id="dock">
        <section id="at-station">
          <div class="intro"><h1 id="title">Monsoon Window</h1><p id="lead"></p></div>
          <div class="ticket">
            <div class="pick" role="radiogroup" aria-label="How long to focus">
              ${DURATIONS.map((m) => `<button role="radio" data-min="${m}">${m} min</button>`).join('')}
              <button role="radio" data-min="0">No timer</button>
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
          <button id="c-speed">${ICONS.speed}<span></span></button>
          <span class="sound"><button id="c-mute"></button><input id="volume" type="range" min="0" max="100" aria-label="Volume" /></span>
          ${import.meta.env.VITE_PREVIEW ? '' : `<button id="c-share" aria-label="Share this view">${ICONS.share}<span>Share this view</span></button>`}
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
      </ul>
      <dl>${[['W', 'Window'], ['L', 'Lamp'], ['D', 'Time of day'], ['S', 'Speed'], ['Space', 'Pull the chain'], ['H', 'Horn'], ['M', 'Mute'], ['R', 'Still view'], ['F', 'Hide the controls']].map(([k, v]) => `<div><dt><kbd>${k}</kbd></dt><dd>${v}</dd></div>`).join('')}</dl>
      <label class="check"><input type="checkbox" id="still" /> Still view: no moving scenery or lightning</label>
      <form method="dialog"><button class="go">Close</button></form>`;
    document.body.appendChild(help);
    this.bind(help as HTMLDialogElement);
    this.render(store.getState());
    store.subscribe((s) => this.render(s));
  }

  private bind(help: HTMLDialogElement) {
    const on = (id: string, fn: () => void) => this.$(id).addEventListener('click', fn), s = this.store;
    on('hot-lamp', this.act.toggleLamp); on('c-lamp', this.act.toggleLamp); on('hot-chain', this.act.pullChain); on('hot-chai', this.act.sip);
    on('c-window', this.act.cycleWindow); on('c-time', () => s.cycleTime()); on('c-speed', () => this.cycleSpeed()); on('c-mute', () => s.toggleMute());
    on('board', this.act.board); on('stop', this.act.stopAtNext); on('c-help', () => help.showModal()); this.$('c-share')?.addEventListener('click', () => void this.share());
    help.addEventListener('click', (e) => { if (e.target === help) help.close(); });
    this.$<HTMLInputElement>('volume').addEventListener('input', (e) => { s.setState({ volume: +(e.target as HTMLInputElement).value / 100, muted: false }); });
    this.$<HTMLInputElement>('still').addEventListener('change', (e) => s.setReducedMotion((e.target as HTMLInputElement).checked));
    const picks = [...document.querySelectorAll<HTMLButtonElement>('.pick button')];
    const pick = (b: HTMLButtonElement) => { const m = +b.dataset.min!; if (m) s.setTimerDuration(m); s.setState({ openEnded: m === 0 }); };
    picks.forEach((b, i) => { b.addEventListener('click', () => pick(b)); b.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (d) { e.preventDefault(); const n = picks[(i + d + picks.length) % picks.length]; pick(n); n.focus(); } }); });
    window.addEventListener('keydown', (e) => {
      const el = e.target as HTMLElement; if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || help.open || (el instanceof HTMLInputElement && el.type !== 'range')) return;
      const key = e.key.toLowerCase();
      if (key === ' ') { if (el.closest('button')) return; e.preventDefault(); this.act.pullChain(); }
      else if (key === 'w') this.act.cycleWindow(); else if (key === 'l') this.act.toggleLamp(); else if (key === 'd') s.cycleTime(); else if (key === 's') this.cycleSpeed();
      else if (key === 'm') s.toggleMute(); else if (key === 'h') this.act.horn(); else if (key === 'r') s.toggleReducedMotion(); else if (key === '?') help.showModal();
      else if (key === 'f') { const z = document.body.classList.toggle('zen'); showToast(z ? 'Controls hidden. Press F or Esc to bring them back.' : 'Controls are back'); }
      else if (key === 'escape') document.body.classList.remove('zen');
    });
    // While riding, the panel steps back until the passenger moves.
    const wake = () => { document.body.classList.remove('settled'); clearTimeout(this.quiet); this.quiet = window.setTimeout(() => { if (this.store.getState().phase !== 'station' && !document.querySelector('#ui :focus-visible')) document.body.classList.add('settled'); }, 6000); };
    for (const t of ['pointermove', 'pointerdown', 'keydown', 'focusin']) window.addEventListener(t, wake, { passive: true });
    wake();
  }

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

  place(l: Layout) {
    const put = (id: string, x: number, y: number, w: number, h: number) => { const st = this.$(id).style; st.left = `${x}px`; st.top = `${y}px`; st.width = `${w}px`; st.height = `${h}px`; };
    put('hot-lamp', l.lamp.x, l.lamp.y, l.lamp.w, l.lamp.h); put('hot-chain', l.chain.x, l.chain.y, l.chain.w, l.chain.h); put('hot-chai', l.chai.x - 6, l.chai.y, l.chai.w + 12, l.chai.h);
    this.$('dock').style.height = `${l.dock}px`;
  }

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
      const first = s.stationIndex === 0;
      text('title', first ? 'Monsoon Window' : end ? 'Madgaon, end of the line' : `You have reached ${here.name}`);
      text('lead', first ? 'A window seat through the rain, for as long as you need to focus.' : end ? 'You rode the whole coast. Go again from Roha whenever you like.' : `Stretch your legs. ${next.name} is next.`);
      text('board', `Board for ${next.name}`);
      document.querySelectorAll<HTMLElement>('.pick button').forEach((b) => { const v = +b.dataset.min!, c = s.openEnded ? v === 0 : v === s.timerDurationMinutes; b.setAttribute('aria-checked', `${c}`); b.tabIndex = c ? 0 : -1; });
      if (!document.querySelector('.pick [aria-checked=true]')) document.querySelector<HTMLElement>('.pick button')!.tabIndex = 0;
    } else {
      text('left', s.openEnded ? `To ${next.name}` : formatTime(s.timerRemainingSeconds));
      text('heading', s.phase === 'arriving' ? `Arriving at ${next.name}` : s.stopRequested ? `Next stop, ${next.name}` : s.speed === 'idle' ? 'Stopped. Pull the chain to go on.' : s.openEnded ? 'Riding without a timer' : `${here.name} to ${next.name}`);
      this.$('stop').hidden = s.phase === 'arriving' || s.stopRequested;
    }
    label('c-window', WINDOW[s.window], 'Window'); label('c-lamp', s.lamp === 'on' ? 'Lamp on' : 'Lamp off', 'Lamp'); label('c-time', TIME[s.time], 'Time of day'); label('c-speed', SPEED[s.speed], 'Speed');
    this.$('hot-lamp').setAttribute('aria-label', s.lamp === 'on' ? 'Turn the lamp off' : 'Turn the lamp on');
    this.$('left').classList.toggle('words', s.openEnded);
    const halted = s.phase === 'riding' && s.speed === 'idle'; this.$('hot-chain').setAttribute('aria-label', halted ? 'Pull the chain to go on' : 'Pull the chain to stop the train'); this.$('hot-chain').dataset.tip = halted ? 'Pull to go on' : 'Pull to stop the train';
    if (p.muted !== s.muted) { this.$('c-mute').innerHTML = s.muted ? ICONS.muted : ICONS.sound; this.$('c-mute').setAttribute('aria-label', s.muted ? 'Turn sound on' : 'Mute'); }
    this.$<HTMLInputElement>('volume').value = `${Math.round(s.volume * 100)}`; this.$<HTMLInputElement>('still').checked = s.reducedMotion;
    const n = STATIONS.length - 1, at = end && s.phase !== 'station' ? 100 * (1 - this.progress(s)) : ((s.stationIndex + this.progress(s)) / n) * 100;
    this.$('train').style.left = this.$('run').style.width = `${at}%`;
    if (p.stationIndex !== s.stationIndex || p.phase !== s.phase) {
      document.querySelectorAll<HTMLElement>('#line b').forEach((b) => { const i = +b.dataset.i!; b.className = i <= s.stationIndex ? 'past' : ''; b.classList.toggle('mark', i === s.stationIndex || i === nextStationIndex(s.stationIndex)); });
      this.$('line').setAttribute('aria-label', `Station ${s.stationIndex + 1} of ${STATIONS.length}: ${here.name}. Next: ${next.name}.`);
    }
    document.title = s.phase === 'station' ? 'Monsoon Window' : s.openEnded ? `To ${next.name}` : `${formatTime(s.timerRemainingSeconds)} to ${next.name}`;
    this.last = s;
  }
}
