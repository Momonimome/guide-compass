import gsap from 'gsap';
import type { Cursor } from '../ui/cursor';
import { lerpK } from '../ui/ease';

/**
 * S0 · Preloader (time based, black). One red dot at the exact centre, a counter at the
 * bottom left. The counter runs to 100 on real progress, never in under 1.6s; a failsafe
 * finishes it at 4s. No spinner, no progress bar, no logo animation, no word "loading".
 */
export class Preloader {
  private el = document.querySelector<HTMLElement>('.preloader')!;
  private count = this.el.querySelector<HTMLElement>('.preloader__count')!;
  private label = this.el.querySelector<HTMLElement>('.preloader__label')!;
  private real = 0;
  private shown = 0;
  private t0 = performance.now();
  private resolve!: () => void;
  readonly done = new Promise<void>((r) => (this.resolve = r));
  private finished = false;

  constructor(private cursor: Cursor) {
    cursor.appear();
    gsap.ticker.add(this.tick);
  }

  /** Real progress, 0..1. */
  set(p: number) {
    this.real = Math.max(this.real, Math.min(1, p));
  }

  private tick = () => {
    this.cursor.frame();
    const elapsed = (performance.now() - this.t0) / 1000;
    const cap = Math.min(1, elapsed / 1.6); // never finishes in under 1.6s
    const target = elapsed >= 4 ? 1 : Math.min(this.real, cap); // failsafe at 4s
    this.shown += (target - this.shown) * lerpK(0.12);
    if (target - this.shown < 0.004) this.shown = target;
    this.count.textContent = String(Math.round(this.shown * 100)).padStart(3, '0');
    if (this.shown >= 1 && !this.finished) {
      this.finished = true;
      gsap.ticker.remove(this.tick);
      this.resolve();
    }
  };

  /** Counter and label fade (0.3s); the dot travels to the pointer and becomes the cursor. */
  async exit() {
    gsap.to([this.count, this.label], { opacity: 0, duration: 0.3, ease: 'power2.out' });
    await new Promise((r) => setTimeout(r, 300));
    const handoff = this.cursor.handoff();
    this.el.classList.add('is-done');
    gsap.set(this.el, { autoAlpha: 0, delay: 0.05 });
    await handoff;
  }
}
