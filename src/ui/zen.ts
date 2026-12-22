import { MOODS } from '../journey/moods';
import type { CompartmentState, Mix, TimeOfDay } from '../types';

const files = import.meta.glob<string>('../assets/moods/*.webp', { eager: true, query: '?url', import: 'default' });
export const moodPicture = (id: string) => files[`../assets/moods/${id}.webp`];
export const moodCards = (attr: string) => MOODS.map((m) => `<button ${attr}="${m.id}"><img src="${moodPicture(m.id)}" alt="" width="640" height="400" /><b>${m.name}</b><span>${m.say}</span></button>`).join('');
const icon = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const FADES = [0, 15, 30, 45, 60, 90], TIMES: [TimeOfDay, string][] = [['dawn', 'Dawn'], ['day', 'Afternoon'], ['dusk', 'Dusk'], ['night', 'Night']];
const SLIDERS: [keyof Mix | 'volume', string][] = [['volume', 'Volume'], ['rain', 'Weather'], ['train', 'Train'], ['music', 'Music']];
export interface ZenActions {
  leave: () => void; sound: (level: number, seconds: number) => void; rest: (on: boolean) => void; pick: (id: string) => void; share: () => void;
  state: () => CompartmentState; level: (part: keyof Mix | 'volume', value: number) => void; light: (t: TimeOfDay | 'pass') => void; passing: () => boolean; mood: () => string;
}
/** Zen: the window and nothing else. A small bar comes when you move, and goes again by itself. */
export class Zen {
  private el = document.createElement('div'); private hide = 0; private wait = 0; private dim = 0; private fade = 0; private breathing = false; private $ = <T extends HTMLElement = HTMLElement>(s: string) => this.el.querySelector<T>(s)!; private all = (s: string) => [...this.el.querySelectorAll<HTMLElement>(s)];
  on = false; asleep = false;
  constructor(private act: ZenActions) {
    this.el.id = 'zen'; this.el.hidden = true;
    const tab = (p: string, d: string, n: string) => `<button data-open="${p}" aria-expanded="false" aria-controls="z-${p}">${icon(d)}<span>${n}</span></button>`;
    this.el.innerHTML = `<div id="breath" hidden><i></i><p><span>Breathe in</span><span>Breathe out</span></p></div>
      <div class="zpop" id="z-scenes" role="group" aria-label="Views" hidden><div class="strip">${moodCards('data-mood')}</div><h3>Light</h3><div class="chips">${TIMES.map(([t, n]) => `<button data-light="${t}">${n}</button>`).join('')}<button data-light="pass">Let the day pass</button></div></div>
      <div class="zpop" id="z-sounds" role="group" aria-label="Sound" hidden>${SLIDERS.map(([k, n]) => `<label>${n}<input type="range" min="0" max="100" data-level="${k}" /></label>`).join('')}</div>
      <div class="zpop" id="z-sleep" role="group" aria-label="Sleep timer" hidden><h3>Fade to dark after</h3><div class="chips">${FADES.map((m) => `<button data-fade="${m}">${m ? `${m} min` : 'Never'}</button>`).join('')}</div><p>The picture and the sound go down together, over a minute.</p></div>
      <div id="zenbar" role="group" aria-label="Zen">${tab('scenes', 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4M15 9h.1', 'Views')}${tab('sounds', 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6', 'Sound')}<button data-breathe aria-pressed="false">${icon('M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z')}<span>Breathe</span></button>${tab('sleep', 'M20 14A8 8 0 1 1 10 4a6.500 6.500 0 0 0 10 10z', 'Sleep')}${document.fullscreenEnabled ? `<button data-full>${icon('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5')}<span>Full screen</span></button>` : ''}${import.meta.env.VITE_PREVIEW ? '' : `<button data-share>${icon('M12 15V4M8 8l4-4 4 4M5 13v7h14v-7')}<span>Send</span></button>`}<button data-leave>${icon('M6 6l12 12M18 6L6 18')}<span>Leave</span></button></div>
      <button id="rest" hidden><b>Rest well</b><span>Tap to come back</span></button>`;
    document.body.append(this.el);
    this.el.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button'), d = b?.dataset; if (!b || !d) return;
      if (b.id === 'rest') this.wake(); else if (d.open) this.open(this.$(`#z-${d.open}`).hidden ? d.open : ''); else if ('breathe' in d) this.breathe(!this.breathing); else if (d.fade) this.fadeAfter(+d.fade); else if (d.mood) { this.open(''); this.act.pick(d.mood); } else if (d.light) { this.act.light(d.light as TimeOfDay | 'pass'); this.sync(); }
      else if ('full' in d) { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined); } else if ('share' in d) this.act.share(); else if ('leave' in d) this.act.leave();
    });
    this.el.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.dataset.level) this.act.level(t.dataset.level as keyof Mix, +t.value / 100); });
    document.addEventListener('fullscreenchange', () => { const s = this.el.querySelector('[data-full] span'); if (s) s.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
    window.addEventListener('pointerdown', (e) => { if (this.on && !(e.target as HTMLElement).closest('.zpop, #zenbar')) this.open(''); });
    for (const t of ['pointermove', 'pointerdown', 'keydown', 'focusin']) window.addEventListener(t, () => (t === 'keydown' && this.asleep ? this.wake() : this.stir()), { passive: true });
  }
  /** With a timer running the ride has its own end and its own line, so there is nothing to fade and nowhere else to go. */
  enter(timed: boolean) { const was = this.on; this.on = true; this.el.hidden = false; this.$('[data-open=scenes]').hidden = this.$('[data-open=sleep]').hidden = timed; this.breathe(false); if (!was || timed) this.fadeAfter(0); this.sync(); this.stir(6000); }
  leave() { if (this.asleep || this.dim) this.wake(); this.open(''); this.on = false; this.el.hidden = true; clearTimeout(this.wait); clearTimeout(this.hide); document.body.classList.remove('still'); if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); }
  /** Shuts an open panel. False if there was none. */
  close(): boolean { const was = this.all('.zpop').some((p) => !p.hidden); this.open(''); return was; }
  private open(which: string) { this.sync(); this.all('.zpop').forEach((p) => { p.hidden = p.id !== `z-${which}`; }); this.all('[data-open]').forEach((b) => b.setAttribute('aria-expanded', `${b.dataset.open === which}`)); }
  private sync() {
    const s = this.act.state(), press = (sel: string, on: (b: HTMLElement) => boolean) => this.all(sel).forEach((b) => b.setAttribute('aria-pressed', `${on(b)}`));
    this.all('[data-level]').forEach((i) => { const k = i.dataset.level as keyof Mix | 'volume'; (i as HTMLInputElement).value = `${Math.round((k === 'volume' ? (s.muted ? 0 : s.volume) : s.mix[k]) * 100)}`; });
    press('[data-light]', (b) => (this.act.passing() ? b.dataset.light === 'pass' : b.dataset.light === s.time)); press('[data-mood]', (b) => b.dataset.mood === this.act.mood()); press('[data-fade]', (b) => +b.dataset.fade! === this.fade);
  }
  private stir(ms = 3500) { if (!this.on) return; if (this.dim && !this.asleep) this.wake(); this.el.classList.add('awake'); document.body.classList.remove('still'); clearTimeout(this.hide); this.hide = window.setTimeout(() => { if (this.el.querySelector(':focus-visible, .zpop:not([hidden])')) { this.stir(); return; } this.el.classList.remove('awake'); document.body.classList.add('still'); }, ms); }
  breathe(on: boolean) { this.breathing = on; this.$('#breath').hidden = !on; this.$('[data-breathe]').setAttribute('aria-pressed', `${on}`); }
  private fadeAfter(min: number) { this.fade = min; clearTimeout(this.wait); this.$('[data-open=sleep] span').textContent = min ? `Sleep ${min}` : 'Sleep'; if (min) this.wait = window.setTimeout(() => this.settle(60), min * 60000); this.sync(); }
  /** Picture and sound go down together, over about a minute. */
  settle(seconds: number) {
    const r = this.$('#rest'); this.open(''); r.hidden = false; r.style.transition = 'none'; r.style.opacity = '0'; void r.offsetWidth; r.style.transition = `opacity ${seconds}s linear`; r.style.opacity = '1'; this.act.sound(0, seconds); this.breathe(false); this.el.classList.remove('awake');
    clearTimeout(this.dim); this.dim = window.setTimeout(() => { this.asleep = true; r.classList.add('on'); this.act.rest(true); }, seconds * 1000);
  }
  wake() { clearTimeout(this.dim); this.dim = 0; const r = this.$('#rest'); r.hidden = true; r.classList.remove('on'); this.act.sound(1, 3); if (this.asleep) { this.asleep = false; this.act.rest(false); } this.fadeAfter(0); }
}
