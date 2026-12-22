import { ROUTES, STATIONS, routeOf } from '../journey/stations';

const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
/** The departures board: the railways, and any station on them to start from. */
export class Departures {
  private el = document.createElement('dialog');
  constructor(private here: () => number, private stamped: () => Set<number>, go: (station: number) => void) {
    this.el.id = 'departures'; this.el.setAttribute('aria-labelledby', 'dep-h'); document.body.append(this.el);
    this.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement, s = t.closest<HTMLElement>('[data-station]'); if (t === this.el || t.closest('[data-close]')) this.el.close();
      else if (s) { this.el.close(); go(+s.dataset.station!); }
    });
  }
  show() {
    const at = this.here(), now = routeOf(at), got = this.stamped();
    this.el.innerHTML = `<header><h2 id="dep-h">Choose a journey</h2><button class="x" data-close aria-label="Close">${X}</button></header>
      ${ROUTES.map((r) => { const list = STATIONS.slice(r.first, r.end), n = list.filter((_, i) => got.has(r.first + i)).length; return `<section class="route" data-route="${r.id}">
        <div class="head"><h3>${r.name}</h3><p>${r.tagline}</p><p class="n">${n} of ${list.length} stamped</p></div>
        <ol>${list.map((s, i) => { const k = r.first + i; return `<li><button data-station="${k}" class="${got.has(k) ? 'got' : ''}" ${k === at ? 'aria-current="true"' : ''}><i></i><span>${s.name}</span><small lang="${r.lang}">${s.local}</small></button></li>`; }).join('')}</ol></section>`; }).join('')}`;
    this.el.showModal(); const mine = this.el.querySelector<HTMLElement>(`[data-route=${now.id}]`)!; this.el.scrollTop = now === ROUTES[0] ? 0 : mine.offsetTop - this.el.offsetTop - 8; mine.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true });
  }
}
