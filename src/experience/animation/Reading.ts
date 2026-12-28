/** Seconds spent on one screenful, and resting at the top and at the bottom. */
const SCREENFUL = 4.5;
const REST = 2.2;
const RETURN = 1.8;

const ease = (t: number) => t * t * (3 - 2 * t);

/** Scrolls a tall picture of a web page down and back up while it is in view, like someone reading. */
export class Reading {
  private time = 0;

  /** `lag` delays this picture behind others, in seconds. */
  constructor(private readonly lag: number) {}

  /** Returns how far down the page is, from 0 to 1. `length` is the page's height in screenfuls. */
  advance(inView: boolean, length: number, delta: number) {
    if (!inView || length <= 1) {
      this.time = 0;
      return 0;
    }
    this.time += delta;
    const down = (length - 1) * SCREENFUL;
    const cycle = REST + down + REST + RETURN;
    const at = Math.max(0, this.time - this.lag) % cycle;
    if (at < REST) return 0;
    if (at < REST + down) return ease((at - REST) / down);
    if (at < REST * 2 + down) return 1;
    return 1 - ease((at - REST * 2 - down) / RETURN);
  }
}
