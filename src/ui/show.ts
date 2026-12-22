import type { Ride } from '../journey/rides';
import type { Rect } from '../graphics/room';
import { describeTicket, paintTicket, saveTicket } from './ticket';
import { showToast } from './toast';

const ready = (a: Animation) => a.finished.catch(() => undefined);

/** The ticket as it is issued on boarding, and handed back stamped on arrival. */
export class TicketShow {
  private el = document.createElement('div'); private cv = document.createElement('canvas'); private run = 0;
  constructor(private bookAt: () => Rect, private sound: { punch: () => void; stamp: () => void }, private calm: () => boolean) {
    this.el.id = 'show'; this.el.hidden = true; this.el.append(this.cv); this.cv.className = 'card'; this.cv.setAttribute('role', 'img');
    const row = document.createElement('div'); row.className = 'row'; row.innerHTML = `<button class="go" data-keep>Put it in the book</button>${import.meta.env.VITE_PREVIEW ? '' : '<button class="plain" data-save>Save as a picture</button>'}`; this.el.append(row);
    row.querySelector('[data-keep]')!.addEventListener('click', () => void this.putAway()); row.querySelector('[data-save]')?.addEventListener('click', () => { saveTicket(this.cv, 'monsoon-window-ticket.png').catch(() => showToast('The picture could not be saved here.')); });
    document.body.append(this.el);
  }
  private async enter() { this.el.hidden = false; this.el.getAnimations({ subtree: true }).forEach((a) => a.cancel()); if (!this.calm()) await ready(this.cv.animate([{ transform: 'translateY(60vh) rotate(7deg)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' })); }
  private pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

  async issue(ride: Ride, number: number) {
    const id = ++this.run; this.el.classList.remove('stay'); this.cv.setAttribute('aria-label', `Your ticket: ${describeTicket(ride)}`);
    paintTicket(this.cv, { ride, number, punched: false, stamped: false }); await this.enter(); await this.pause(450); if (id !== this.run) return;
    paintTicket(this.cv, { ride, number, punched: true, stamped: false }); this.sound.punch(); if (!this.calm()) this.cv.animate([{ translate: '0 0' }, { translate: '0 7px' }, { translate: '0 0' }], { duration: 150 });
    await this.pause(1500); if (id === this.run) await this.putAway();
  }
  async stamp(ride: Ride, number: number) {
    const id = ++this.run; this.el.classList.add('stay'); this.cv.setAttribute('aria-label', `Your ticket, stamped: ${describeTicket(ride)}`);
    paintTicket(this.cv, { ride, number, punched: true, stamped: false }); await this.enter(); await this.pause(500); if (id !== this.run) return;
    paintTicket(this.cv, { ride, number, punched: true, stamped: true }); this.sound.stamp(); if (!this.calm()) this.cv.animate([{ scale: 0.965 }, { scale: 1.01 }, { scale: 1 }], { duration: 240, easing: 'ease-out' });
  }
  async putAway() {
    if (this.el.hidden) return; const id = ++this.run, b = this.bookAt(), r = this.cv.getBoundingClientRect(); this.el.classList.remove('stay');
    if (!this.calm()) await ready(this.cv.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.x + b.w / 2 - r.x - r.width / 2}px, ${b.y - r.y - r.height / 2}px) scale(.09)`, opacity: 0.9 }], { duration: 560, easing: 'cubic-bezier(.6,0,.7,.4)', fill: 'forwards' }));
    if (id === this.run) this.el.hidden = true;
  }
}
