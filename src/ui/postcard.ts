import { STATIONS, routeOf } from '../journey/stations';
import { paintStamp, saveTicket } from './ticket';
import { showToast } from './toast';

/** A picture of the view just as it was, printed as a card. */
export class Postcard {
  private el = document.createElement('dialog'); private cv = document.createElement('canvas');
  constructor() {
    this.el.id = 'postcard'; this.el.setAttribute('aria-label', 'Your postcard'); this.cv.setAttribute('role', 'img'); this.cv.className = 'photo';
    const row = document.createElement('div'); row.className = 'row'; row.innerHTML = `${import.meta.env.VITE_PREVIEW ? '' : '<button class="go" data-save>Save the postcard</button>'}<button class="plain" data-close>Close</button>`;
    this.el.append(this.cv, row); document.body.append(this.el);
    this.el.addEventListener('click', (e) => { const t = e.target as HTMLElement; if (t === this.el || t.closest('[data-close]')) this.el.close(); else if (t.closest('[data-save]')) saveTicket(this.cv, 'monsoon-window-postcard.png').catch(() => showToast('The picture could not be saved here.')); });
  }
  show(view: HTMLCanvasElement, win: { x: number; y: number; w: number; h: number }, station: number, between: string | null, light: string) {
    const W = 1500, H = 1130, M = 46, c = this.cv.getContext('2d')!; this.cv.width = W; this.cv.height = H; const s = STATIONS[station], iw = W - M * 2, ih = 850;
    c.fillStyle = 'rgb(246,238,218)'; c.fillRect(0, 0, W, H);
    const k = Math.max(iw / win.w, ih / win.h), sw = iw / k, sh = ih / k; c.imageSmoothingQuality = 'high'; c.drawImage(view, win.x + (win.w - sw) / 2, win.y + (win.h - sh) / 2, sw, sh, M, M, iw, ih);
    c.fillStyle = 'rgb(38,30,26)'; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; const title = between ?? s.name; let px = 88; do c.font = `700 ${px}px Khand, Catamaran, "Hind Siliguri"`; while (c.measureText(title).width > 1010 && (px -= 3) > 30); c.fillText(title, M, 1000);
    c.font = '400 34px Mukta'; c.fillStyle = 'rgba(38,30,26,.76)'; c.fillText(`${routeOf(station).name}, ${light}, ${new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}`, M + 2, 1056);
    paintStamp(c, station, W - 200, 950, 142, -0.14, 'rgb(28,62,128)');
    this.cv.setAttribute('aria-label', `Postcard: ${title}`); this.el.showModal();
  }
}
