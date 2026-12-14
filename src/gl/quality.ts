export type Tier = 'high' | 'low';

/**
 * Averages the frame time over the first 40 consecutively rendered frames.
 * Above 22 ms the site switches to the low tier: pixel ratio 1, crystal without
 * transmission, 5 x 8 link geometry, grain off.
 */
export class Quality {
  tier: Tier;
  readonly touch = matchMedia('(hover: none), (pointer: coarse)').matches;
  private samples: number[] = [];
  private last = 0;
  private decided = false;
  onLow: (() => void) | null = null;

  constructor() {
    const forced = new URLSearchParams(location.search).get('q');
    this.tier = forced === 'low' ? 'low' : 'high';
    if (forced) this.decided = true;
  }

  get pixelRatio() {
    if (this.tier === 'low') return 1;
    return Math.min(window.devicePixelRatio || 1, this.touch ? 1.5 : 2);
  }

  /** Call once per rendered frame. Gaps (frames not rendered) restart the interval. */
  sample(now: number) {
    if (this.decided) return;
    if (this.last) {
      const dt = now - this.last;
      if (dt < 250) this.samples.push(dt);
    }
    this.last = now;
    if (this.samples.length >= 40) {
      this.decided = true;
      const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
      if (avg > 22) {
        this.tier = 'low';
        document.documentElement.classList.add('q-low');
        this.onLow?.();
      }
    }
  }

  gap() {
    this.last = 0;
  }
}
