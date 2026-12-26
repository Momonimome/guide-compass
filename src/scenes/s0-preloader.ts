import gsap from 'gsap';
import { find } from '../lib/dom';
import { follow } from '../lib/frame';
import { clamp01 } from '../lib/math';
import type { Cursor } from '../ui/cursor';

/** The counter takes at least this long, so it is read as a count and not as a flicker. */
const MIN_SECONDS = 0.8;
/** The counter finishes by now whatever happens. The page still waits for the 3D. */
const MAX_SECONDS = 4;

/**
 * S0 · Preloader. Black, one red dot at the exact centre, and a counter that follows real
 * progress. The dot then travels to the pointer and becomes the cursor.
 */
export class Preloader {
  /** Resolves when the counter reads 100. */
  readonly done: Promise<void>;

  private readonly el = find('.preloader');
  private readonly count = find('.preloader__count', this.el);
  private readonly label = find('.preloader__label', this.el);
  private readonly startedAt = performance.now();
  private progress = 0;
  private shown = 0;
  private finish!: () => void;

  constructor(private readonly cursor: Cursor) {
    this.done = new Promise((resolve) => {
      this.finish = resolve;
    });
    cursor.appear();
    gsap.ticker.add(this.tick);
  }

  /** Reports real progress, 0..1. It never runs backwards. */
  set(progress: number) {
    this.progress = Math.max(this.progress, clamp01(progress));
  }

  private readonly tick = () => {
    this.cursor.frame();
    const elapsed = (performance.now() - this.startedAt) / 1000;
    const goal = elapsed >= MAX_SECONDS ? 1 : Math.min(this.progress, elapsed / MIN_SECONDS);
    this.shown += (goal - this.shown) * follow(0.16);
    if (goal - this.shown < 0.004) this.shown = goal;
    this.count.textContent = String(Math.round(this.shown * 100)).padStart(3, '0');
    if (this.shown < 1) return;
    gsap.ticker.remove(this.tick);
    this.finish();
  };

  /** The counter fades, then the dot travels to the pointer and the page is uncovered. */
  async exit() {
    await gsap.to([this.count, this.label], { opacity: 0, duration: 0.25, ease: 'power2.out' });
    const arrived = this.cursor.handOver();
    gsap.set(this.el, { autoAlpha: 0, delay: 0.05 });
    await arrived;
  }
}
