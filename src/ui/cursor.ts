import gsap from 'gsap';
import { lerpK } from './ease';

/**
 * The visitor is the red dot. A solid 14px circle that follows the pointer with a lerp
 * of 0.18. Over a link or button it shrinks to 6px inside a 44px ring. Press: 0.8.
 * It is also the preloader's dot, and the S4 red collapses into it.
 */
export class Cursor {
  readonly el: HTMLElement;
  readonly dot: HTMLElement;
  readonly ring: HTMLElement;
  readonly label: HTMLElement;
  /** Fine pointer with hover: the custom cursor runs. */
  readonly fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2, seen: false };
  pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  /** When set, the dot is pulled to this point (S8). strength 0..1. */
  pull: { x: number; y: number; k: number } | null = null;
  /** When set (px), the dot is drawn at exactly this diameter (S8 lock). */
  size: number | null = null;
  free = false;
  private scale = { v: 0 };
  private hover = false;
  private press = false;
  private inside = true;
  private drag = false;
  private ringK = 0;
  private dotK = 1;
  /** The page scrolled under a still pointer: what is under it may have changed. */
  private stale = false;

  constructor(root: HTMLElement) {
    this.el = root;
    this.dot = root.querySelector('.cursor__dot')!;
    this.ring = root.querySelector('.cursor__ring')!;
    this.label = root.querySelector('.cursor__label')!;
    this.place(this.pos.x, this.pos.y);

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
      this.pointer.seen = true;
      this.inside = true;
      this.hit(e.target as Element | null);
    }, { passive: true });
    window.addEventListener('scroll', () => { this.stale = true; }, { passive: true });
    window.addEventListener('pointerdown', () => { this.press = true; }, { passive: true });
    window.addEventListener('pointerup', () => { this.press = false; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { this.inside = false; });
    document.documentElement.addEventListener('pointerenter', () => { this.inside = true; });
    window.addEventListener('blur', () => { this.inside = false; });
  }

  /** Ring over controls (not disabled ones), DRAG over the S5 cards. */
  private hit(t: Element | null) {
    this.hover = !!t?.closest?.('a, button:not(:disabled), input:not(:disabled), label, [role="button"]');
    this.drag = !this.hover && !!t?.closest?.('.card');
  }

  private place(x: number, y: number) {
    this.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  /** S0: the dot scales in at the centre with a slight overshoot. */
  appear() {
    gsap.to(this.scale, { v: 1, duration: 0.4, ease: 'back.out(2.2)' });
  }

  /** S0 end: travel to the pointer and become the cursor; on touch, shrink to nothing. */
  handoff(): Promise<void> {
    return new Promise((done) => {
      if (!this.fine) {
        gsap.to(this.scale, { v: 0, duration: 0.5, ease: 'power2.in', onComplete: () => done() });
        return;
      }
      const from = { ...this.pos };
      const k = { t: 0 };
      gsap.to(k, {
        t: 1, duration: 0.6, ease: 'expo.inOut',
        onUpdate: () => {
          this.pos.x = from.x + (this.pointer.x - from.x) * k.t;
          this.pos.y = from.y + (this.pointer.y - from.y) * k.t;
        },
        onComplete: () => {
          this.free = true;
          document.documentElement.classList.add('has-cursor');
          done();
        },
      });
    });
  }

  /** Per frame. */
  frame() {
    if (this.stale && this.free && this.pointer.seen) {
      this.stale = false;
      this.hit(document.elementFromPoint(this.pointer.x, this.pointer.y));
    }
    if (this.free) {
      let tx = this.pointer.x, ty = this.pointer.y;
      if (this.pull) {
        tx += (this.pull.x - tx) * this.pull.k;
        ty += (this.pull.y - ty) * this.pull.k;
      }
      const f = lerpK(0.18);
      this.pos.x += (tx - this.pos.x) * f;
      this.pos.y += (ty - this.pos.y) * f;
    }
    this.place(this.pos.x, this.pos.y);

    const interactive = this.free && (this.hover || this.drag) && this.size === null;
    this.ringK += ((interactive ? 1 : 0) - this.ringK) * lerpK(0.2);
    const targetDot = this.size !== null ? this.size / 14 : interactive && this.hover ? 6 / 14 : 1;
    this.dotK += (targetDot - this.dotK) * lerpK(this.size !== null ? 0.3 : 0.2);
    const press = this.press && this.free ? 0.8 : 1;
    const vis = this.free ? (this.inside ? 1 : 0) : 1;
    this.dot.style.transform = `scale(${(this.scale.v * this.dotK * press * vis).toFixed(4)})`;
    this.ring.style.transform = `scale(${(this.ringK * press * vis).toFixed(4)})`;
    this.ring.style.opacity = String(this.ringK * vis);
    this.label.style.opacity = this.drag && !this.hover ? String(this.ringK) : '0';
  }
}
