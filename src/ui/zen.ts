const FADES = [0, 15, 30, 60];
/** Zen: the window and nothing else. A small bar comes when you move, and goes again by itself. */
export class Zen {
  private el = document.createElement('div'); private hide = 0; private wait = 0; private dim = 0; private fade = 0; private breathing = false; private $ = (s: string) => this.el.querySelector<HTMLElement>(s)!;
  on = false; asleep = false;
  constructor(private act: { leave: () => void; sound: (level: number, seconds: number) => void; rest: (on: boolean) => void }) {
    this.el.id = 'zen'; this.el.hidden = true;
    this.el.innerHTML = `<div id="breath" hidden><i></i><p><span>Breathe in</span><span>Breathe out</span></p></div>
      <div id="zenbar" role="group" aria-label="Zen"><button data-breathe aria-pressed="false">Breathe with me</button><button data-fade></button><button data-leave>Leave Zen</button></div>
      <button id="rest" hidden><b>Rest well</b><span>Tap to come back</span></button>`;
    document.body.append(this.el);
    this.$('[data-breathe]').addEventListener('click', () => this.breathe(!this.breathing)); this.$('[data-leave]').addEventListener('click', () => this.act.leave()); this.$('[data-fade]').addEventListener('click', () => this.fadeAfter(FADES[(FADES.indexOf(this.fade) + 1) % FADES.length])); this.$('#rest').addEventListener('click', () => this.wake());
    for (const t of ['pointermove', 'pointerdown', 'keydown', 'focusin']) window.addEventListener(t, () => (t === 'keydown' && this.asleep ? this.wake() : this.stir()), { passive: true });
  }
  /** With a timer running the ride has its own end, so there is nothing to fade. */
  enter(timed: boolean) { this.on = true; this.el.hidden = false; this.$('[data-fade]').hidden = timed; this.breathe(false); this.fadeAfter(0); this.stir(6000); }
  leave() { if (this.asleep || this.dim) this.wake(); this.on = false; this.el.hidden = true; clearTimeout(this.wait); clearTimeout(this.hide); document.body.classList.remove('still'); }
  private stir(ms = 3500) { if (!this.on) return; if (this.dim && !this.asleep) this.wake(); this.el.classList.add('awake'); document.body.classList.remove('still'); clearTimeout(this.hide); this.hide = window.setTimeout(() => { if (this.el.querySelector(':focus-visible')) return; this.el.classList.remove('awake'); document.body.classList.add('still'); }, ms); }
  private breathe(on: boolean) { this.breathing = on; this.$('#breath').hidden = !on; this.$('[data-breathe]').setAttribute('aria-pressed', `${on}`); }
  private fadeAfter(min: number) {
    this.fade = min; clearTimeout(this.wait); this.$('[data-fade]').textContent = min ? `Fades out in ${min} min` : 'Never fades out'; this.$('[data-fade]').setAttribute('aria-label', `${min ? `Fades out in ${min} minutes` : 'Never fades out'}. Change.`);
    if (min) this.wait = window.setTimeout(() => this.settle(60), min * 60000);
  }
  /** Picture and sound go down together, over about a minute. */
  settle(seconds: number) {
    const r = this.$('#rest'); r.hidden = false; r.style.transition = 'none'; r.style.opacity = '0'; void r.offsetWidth; r.style.transition = `opacity ${seconds}s linear`; r.style.opacity = '1'; this.act.sound(0, seconds); this.breathe(false); this.el.classList.remove('awake');
    clearTimeout(this.dim); this.dim = window.setTimeout(() => { this.asleep = true; r.classList.add('on'); this.act.rest(true); }, seconds * 1000);
  }
  wake() { clearTimeout(this.dim); this.dim = 0; const r = this.$('#rest'); r.hidden = true; r.classList.remove('on'); this.act.sound(1, 3); if (this.asleep) { this.asleep = false; this.act.rest(false); } this.fadeAfter(0); }
}
