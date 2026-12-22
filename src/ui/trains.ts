import { TRAINS, trainOf, type Train, type TrainId } from '../journey/trains';
import { ROUTES } from '../journey/stations';

const css = (c: number[], k = 1) => `rgb(${c.map((v) => Math.min(255, Math.round(v * k))).join(' ')})`;
/** A little coach in the colours of its train. */
export const coachPicture = (t: Train) => `<svg class="coach" viewBox="0 0 240 78" aria-hidden="true"><g stroke="none"><rect x="8" y="62" width="224" height="5" fill="#101418"/>${[28, 50, 190, 212].map((x) => `<circle cx="${x}" cy="67" r="8" fill="#101418"/>`).join('')}<rect x="2" y="6" width="236" height="56" rx="7" fill="${css(t.body)}"/><rect x="2" y="6" width="236" height="7" rx="3" fill="#8b9698"/><rect x="2" y="18" width="236" height="24" fill="${css(t.band)}"/><rect x="2" y="46" width="236" height="3" fill="${css(t.line)}"/>${Array.from({ length: 11 }, (_, i) => `<rect x="${32 + i * 16.4}" y="21" width="12" height="17" rx="1.500" fill="#1d2a35"/><rect x="${32 + i * 16.4}" y="21" width="12" height="7" fill="#ffd98c"/>`).join('')}<rect x="10" y="17" width="13" height="42" fill="${css(t.body, 0.72)}"/><rect x="217" y="17" width="13" height="42" fill="${css(t.body, 0.72)}"/></g></svg>`;
/** The page takes the colours of the train as well. */
export function dress(id: TrainId) {
  const t = trainOf(id), st = document.documentElement.style; st.setProperty('--panel', css(t.seat, 0.82)); st.setProperty('--panel-2', css(t.seat, 1.12)); st.setProperty('--deep', css(t.seat, 0.6)); st.setProperty('--body', css(t.body)); st.setProperty('--band', css(t.band)); document.body.dataset.train = id;
}
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
export class TrainShed {
  private el = document.createElement('dialog');
  constructor(private now: () => { chosen: TrainId | ''; own: TrainId; route: string }, choose: (id: TrainId | '') => void) {
    this.el.id = 'trains'; this.el.setAttribute('aria-labelledby', 'tr-h'); document.body.append(this.el);
    this.el.addEventListener('click', (e) => { const t = e.target as HTMLElement, b = t.closest<HTMLElement>('[data-train]'); if (t === this.el || t.closest('[data-close]')) this.el.close(); else if (b) { this.el.close(); choose(b.dataset.train as TrainId | ''); } });
  }
  show() {
    const { chosen, own, route } = this.now(), usual = trainOf(own), name = ROUTES.find((r) => r.id === route)!.name;
    this.el.innerHTML = `<header><h2 id="tr-h">Choose your train</h2><button class="x" data-close aria-label="Close">${X}</button></header><p>Your seat, curtains, walls and ticket change with it.</p>
      <div class="shed">${TRAINS.map((t) => `<button data-train="${t.id}" aria-pressed="${chosen === t.id || (!chosen && own === t.id)}">${coachPicture(t)}<b>${t.name}</b><i lang="hi">${t.local}</i><span>${t.say}</span></button>`).join('')}</div>
      <button class="plain" data-train="" ${chosen ? '' : 'hidden'}>Use each journey’s own train (${name}: ${usual.name})</button><small>Drawn as a tribute. Monsoon Window has no connection with Indian Railways.</small>`;
    this.el.showModal(); this.el.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
  }
}
