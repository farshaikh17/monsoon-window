import { trainOf } from '../journey/trains';
import { PLACES } from './controls';
import { ROUTES, STATIONS, routeOf, scriptOf } from '../journey/stations';

const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
/** The departures board: the railways, and any station on them to start from. */
export class Departures {
  private el = document.createElement('dialog');
  constructor(private here: () => number, private stamped: () => Set<number>, go: (station: number) => void) {
    this.el.id = 'departures'; this.el.setAttribute('aria-labelledby', 'dep-h'); document.body.append(this.el);
    this.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement, s = t.closest<HTMLElement>('[data-station]'); if (t === this.el || t.closest('[data-close]')) this.el.close();
      else if (t.closest('[data-line]')) { this.open = t.closest<HTMLElement>('[data-line]')!.dataset.line!; this.draw(); this.el.querySelector<HTMLElement>(`[data-line=${this.open}]`)?.focus({ preventScroll: true }); }
      else if (s) { this.el.close(); go(+s.dataset.station!); }
    });
  }
  private open = '';
  show() { this.open = routeOf(this.here()).id; this.draw(); this.el.showModal(); this.el.scrollTop = 0; this.el.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true }); }
  private draw() {
    const at = this.here(), got = this.stamped(), r = ROUTES.find((q) => q.id === this.open)!, list = STATIONS.slice(r.first, r.end), n = list.filter((_, i) => got.has(r.first + i)).length;
    this.el.innerHTML = `<header><h2 id="dep-h">Choose a journey</h2><button class="x" data-close aria-label="Close">${X}</button></header>
      <div class="lines" role="group" aria-label="Journeys">${ROUTES.map((q) => `<button data-line="${q.id}" aria-pressed="${q === r}"><img src="${PLACES[q.id][0]}" alt="" width="160" height="100" /><b>${PLACES[q.id][1]}</b></button>`).join('')}</div>
      <section class="route"><div class="head"><h3>${r.name}</h3><p>${r.tagline}</p><p class="n">${n} of ${list.length} stamped. Usual train: ${trainOf(r.train).name}</p></div>
        <ol>${list.map((s, i) => { const k = r.first + i; return `<li><button data-station="${k}" class="${got.has(k) ? 'got' : ''}" ${k === at ? 'aria-current="true"' : ''}><i></i><span>${s.name}</span><small lang="${scriptOf(s.local) === 'hi' ? r.lang : scriptOf(s.local)}">${s.local}</small></button></li>`; }).join('')}</ol>
        <button class="go" data-station="${r.first}">Start from ${STATIONS[r.first].name}</button></section>`;
  }
}
