import { describeMinutes, tally, week, type Ride } from '../journey/rides';
import { ROUTES, STATIONS } from '../journey/stations';
import { describeTicket, paintTicket, saveTicket } from './ticket';
import { showToast } from './toast';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const GOAL_KEY = 'monsoon-window.goal', GOALS = [30, 60, 120, 180, 240];
export function goal(): number { try { const n = Number(localStorage.getItem(GOAL_KEY)); return GOALS.includes(n) ? n : 60; } catch { return 60; } }

/** The blue book on the ledge: stamps, time ridden, and every ticket kept. */
export class TicketBook {
  private el = document.createElement('dialog');
  constructor(private rides: () => Ride[], private clear: () => void) {
    this.el.id = 'book'; this.el.setAttribute('aria-labelledby', 'book-h'); document.body.appendChild(this.el);
    this.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement, row = t.closest<HTMLElement>('[data-ride]');
      if (t === this.el || t.closest('[data-close]')) this.el.close();
      else if (t.closest('[data-back]')) this.pages();
      else if (row) this.ticket(+row.dataset.ride!);
      else if (t.closest('[data-clear]')) { const f = this.el.querySelector<HTMLElement>('.foot')!; f.innerHTML = `<p>Erase every ticket and stamp on this device?</p><button class="plain" data-sure>Erase them</button><button class="plain" data-keep>Keep them</button>`; f.querySelector<HTMLElement>('[data-keep]')!.focus(); }
      else if (t.closest('[data-goal]')) { try { localStorage.setItem(GOAL_KEY, String(GOALS[(GOALS.indexOf(goal()) + 1) % GOALS.length])); } catch { /* private window */ } this.pages(); this.el.querySelector<HTMLElement>('[data-goal]')!.focus(); }
      else if (t.closest('[data-sure]')) { this.clear(); this.pages(); }
      else if (t.closest('[data-keep]')) this.pages();
    });
  }
  get open() { return this.el.open; }
  show() { this.pages(); if (!this.el.open) this.el.showModal(); }

  private pages() {
    const rides = this.rides(), t = tally(rides, Date.now()), fmt = (at: number) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    const days = week(rides, Date.now()), aim = goal(), top = Math.max(aim * 1.15, ...days.map((d) => d.minutes));
    const fact = (v: string, k: string) => `<div><dd>${v}</dd><dt>${k}</dt></div>`;
    this.el.innerHTML = `
      <header><h2 id="book-h">Ticket book</h2><button class="x" data-close aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
      <div class="spread">
        <section aria-label="Stamps" tabindex="0"><p class="count">${t.stamps.size} of ${STATIONS.length} stations stamped</p>
          ${ROUTES.map((q) => `<h3>${q.name}</h3><ul class="stamps">${STATIONS.slice(q.first, q.end).map((s, j) => { const i = q.first + j; return `<li class="${t.stamps.has(i) ? 'got' : ''}"><svg viewBox="-6 -6 60 60" aria-hidden="true" style="rotate:${((i * 37) % 17) - 8}deg"><circle cx="24" cy="24" r="28"/><path d="${s.stamp}"/></svg><span>${s.name}</span></li>`; }).join('')}</ul>`).join('')}</section>
        <section aria-label="Rides">
          <dl class="facts">${fact(describeMinutes(t.today), 'today')}${fact(describeMinutes(t.minutes), 'in all')}${fact(String(t.rides), t.rides === 1 ? 'ride' : 'rides')}${fact(String(t.days), t.days === 1 ? 'day' : 'days')}</dl>
          <figure class="week"><figcaption><span>Last seven days</span><button class="plain" data-goal aria-label="Daily goal ${describeMinutes(aim)}. Change it.">Goal: ${describeMinutes(aim)} a day</button></figcaption><ol style="--aim:${(aim / top) * 100}%">${days.map((d, i) => `<li class="${d.minutes >= aim ? 'met' : ''}"><b>${d.minutes ? describeMinutes(d.minutes) : ''}</b><i style="height:${(d.minutes / top) * 100}%"></i><span>${i === 6 ? 'Today' : new Date(d.day).toLocaleDateString(undefined, { weekday: 'short' })}</span></li>`).join('')}</ol></figure>
          ${rides.length ? `<ol class="rides">${rides.map((r, i) => `<li><button data-ride="${i}"><b>${STATIONS[r.from].name} to ${STATIONS[r.to].name}</b><i>${r.minutes ? describeMinutes(r.minutes) : 'Short hop'}</i><span>${esc(r.task) || '&nbsp;'}</span><i>${fmt(r.at)}</i></button></li>`).reverse().join('')}</ol><div class="foot"><p>Kept only on this device.</p><button class="plain" data-clear>Erase the book</button></div>` : `<p class="none">Your first ticket goes here. Board the train and ride to the next station to earn its stamp.</p>`}
        </section>
      </div>`;
  }
  private ticket(i: number) {
    const r = this.rides()[i]; if (!r) return;
    this.el.innerHTML = `<header><h2 id="book-h">Ticket ${String(i + 1).padStart(4, '0')}</h2><button class="x" data-close aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><canvas class="card" role="img" aria-label="${esc(describeTicket(r))}"></canvas><div class="row"><button class="go" data-back>Back to the book</button>${import.meta.env.VITE_PREVIEW ? '' : '<button class="plain" id="b-save">Save as a picture</button>'}</div>`;
    const cv = this.el.querySelector('canvas')!; paintTicket(cv, { ride: r, number: i + 1, punched: true, stamped: true });
    this.el.querySelector('#b-save')?.addEventListener('click', () => { saveTicket(cv, `monsoon-window-${i + 1}.png`).catch(() => showToast('The picture could not be saved here.')); });
    this.el.querySelector<HTMLElement>('[data-back]')!.focus();
  }
}
