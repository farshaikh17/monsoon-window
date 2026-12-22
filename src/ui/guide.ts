/** A short walk round the compartment, pointing at the real things. Everything stays usable while it runs. */
interface Step { at: string; title: string; say: string }
const STEPS: Step[] = [
  { at: '.pick', title: 'Choose how long to focus', say: 'Your ride lasts exactly this long. Or ride with no timer and just look out.' },
  { at: '#board', title: 'Board, and start your work', say: 'The timer starts when the train leaves. When it runs out, the train pulls in at the next station.' },
  { at: '#hot-chain', title: 'Need to pause?', say: 'Pull the red chain. The train and your timer stop until you pull it again.' },
  { at: '#c-zen', title: 'Just want some peace?', say: 'Zen hides everything but the window. No timer, no horns, nobody calling. It rides on by itself, and can fade out while you fall asleep.' },
];
const KEY = 'monsoon-window.guided';
export const guided = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };

export class Guide {
  private ring = document.createElement('div'); private box = document.createElement('div'); private i = 0; private raf = 0; private from: Element | null = null;
  constructor() {
    this.ring.id = 'ring'; this.box.id = 'guide'; this.box.setAttribute('role', 'dialog'); this.box.setAttribute('aria-labelledby', 'guide-h'); this.box.setAttribute('aria-describedby', 'guide-p'); this.ring.hidden = this.box.hidden = true;
    this.box.innerHTML = '<h2 id="guide-h"></h2><p id="guide-p" aria-live="polite"></p><div class="row"><span></span><button class="plain" data-skip>Skip</button><button class="go" data-next></button></div>';
    document.body.append(this.ring, this.box);
    this.box.addEventListener('click', (e) => { const t = e.target as HTMLElement; if (t.closest('[data-skip]')) this.end(); else if (t.closest('[data-next]')) { if (++this.i < STEPS.length) this.step(); else this.end(); } });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !this.box.hidden) { e.stopPropagation(); this.end(); } }, true);
  }
  start() { this.from = document.activeElement; this.i = 0; this.ring.hidden = this.box.hidden = false; this.step(); const follow = () => { this.place(); this.raf = requestAnimationFrame(follow); }; cancelAnimationFrame(this.raf); follow(); }
  end() {
    if (this.box.hidden) return; cancelAnimationFrame(this.raf); this.ring.hidden = this.box.hidden = true; try { localStorage.setItem(KEY, '1'); } catch { /* private window: it will offer again */ }
    const b = document.getElementById('board'); if (b?.offsetParent) b.focus({ preventScroll: true }); else (this.from as HTMLElement | null)?.focus?.({ preventScroll: true });
  }
  private step() {
    const s = STEPS[this.i], last = this.i === STEPS.length - 1; this.box.querySelector('h2')!.textContent = s.title; this.box.querySelector('p')!.textContent = s.say; this.box.querySelector('span')!.textContent = `${this.i + 1} of ${STEPS.length}`;
    this.box.querySelector<HTMLElement>('[data-skip]')!.hidden = last; const n = this.box.querySelector<HTMLElement>('[data-next]')!; n.textContent = last ? 'Got it' : 'Next'; n.focus({ preventScroll: true });
  }
  private place() {
    const el = document.querySelector(STEPS[this.i].at), r = el?.getBoundingClientRect(); if (!r || !r.width) { this.ring.style.opacity = '0'; return; }
    const pad = 8, st = this.ring.style; st.opacity = '1'; st.left = `${r.left - pad}px`; st.top = `${r.top - pad}px`; st.width = `${r.width + pad * 2}px`; st.height = `${r.height + pad * 2}px`;
    const w = this.box.offsetWidth, h = this.box.offsetHeight, above = r.top - pad - 14 - h, y = above >= 10 ? above : Math.min(innerHeight - h - 10, r.bottom + pad + 14);
    this.box.style.left = `${Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2))}px`; this.box.style.top = `${Math.max(10, y)}px`;
  }
}
