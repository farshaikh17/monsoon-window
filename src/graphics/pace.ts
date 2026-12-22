/** How sharply to draw, from lightest to finest: millions of pixels for the whole picture, the world outside, and the far hills and sky. */
export const LEVELS = [[0.45, 0.2, 0.07], [0.8, 0.36, 0.11], [1.3, 0.6, 0.16], [2, 0.95, 0.22], [2.8, 1.4, 0.3]] as const;
const GAP = 1000 / 30, SETTLE = 4, CLIMB = 110;

/**
 * Keeps the drawing inside what the machine can do, so the rest of the browser always has room.
 * At most one frame is ever waiting on the graphics chip, and the chip rests at least as long as it works.
 */
export class Pace {
  level: number; private sent = 0; private next = 0; private since = 0; private good = 0; private bad = 0;
  constructor(public ceiling = LEVELS.length - 1) { this.level = Math.min(1, ceiling); }
  due(now: number) { return now >= this.next; }
  started(now: number) { this.sent = now; this.next = now + GAP - 4; }
  /** The chip has finished. Returns true when the sharpness should change. */
  finished(now: number): boolean {
    const cost = now - this.sent; this.next = Math.max(this.next, this.sent + cost * 2);
    if (this.since++ < SETTLE) return false;
    if (cost > 24) { this.good = 0; this.bad += cost > 120 ? 6 : 1; } else { this.good++; this.bad = Math.max(0, this.bad - 0.2); }
    if (this.bad >= 5 && this.level > 0) { this.to(this.level - (cost > 120 ? 2 : 1)); this.ceiling = this.level; return true; }
    if (this.good >= CLIMB && this.level < this.ceiling) { this.to(this.level + 1); return true; }
    return false;
  }
  limit(ceiling: number) { this.ceiling = ceiling; if (this.level > ceiling) { this.to(ceiling); return true; } return false; }
  /** The chip was taken away: start again from the lightest. */
  reset() { this.ceiling = 0; this.to(0); this.next = 0; }
  private to(level: number) { this.level = Math.max(0, level); this.since = this.good = this.bad = 0; }
}
