import gsap from 'gsap';
import { find } from '../lib/dom';
import { follow } from '../lib/frame';
import { lerp } from '../lib/math';

interface Point {
  x: number;
  y: number;
}

/** Diameters in px. */
const DOT = 14;
const DOT_IN_RING = 6;
/** The ring grows by this much to hold the word DRAG. */
const CARD_RING = 1.4;

const CONTROLS = 'a, button:not(:disabled), input:not(:disabled), label, [role="button"]';

/**
 * The visitor is the red dot. It follows the pointer, shrinks inside a ring over anything that
 * can be clicked, and offers DRAG over the cards in S5. It is also the preloader's dot, and
 * what the red of S4 shrinks into.
 */
export class Cursor {
  /** A mouse or trackpad. On touch the dot only appears in the preloader. */
  readonly fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  /** Where the pointer is. */
  readonly pointer: Point = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  /** Where the dot is, a little behind. */
  readonly position: Point = { ...this.pointer };
  /** True once the dot has left the preloader and follows the pointer. */
  free = false;

  private readonly dot: HTMLElement;
  private readonly ring: HTMLElement;

  private pull: (Point & { strength: number; size: number | null }) | null = null;
  private over: 'nothing' | 'control' | 'card' = 'nothing';
  private pressed = false;
  private inWindow = true;
  /** The page has scrolled under a still pointer, so what lies beneath may have changed. */
  private stale = false;

  /** Animated values, all as scales. */
  private readonly shown = { scale: 0 };
  private ringScale = 0;
  private dotScale = 1;

  constructor(private readonly el: HTMLElement) {
    this.dot = find('.cursor__dot', el);
    this.ring = find('.cursor__ring', el);
    this.listen();
    this.frame();
  }

  /** Follows the pointer from now on, in place of the system cursor. */
  start() {
    this.free = true;
    document.documentElement.classList.add('has-cursor');
  }

  /** The dot scales in, with a slight overshoot. */
  appear() {
    gsap.to(this.shown, { scale: 1, duration: 0.4, ease: 'back.out(2.2)' });
  }

  /** The preloader's dot travels to the pointer and becomes the cursor. On touch it goes. */
  async handOver() {
    if (!this.fine) {
      await gsap.to(this.shown, { scale: 0, duration: 0.5, ease: 'power2.in' });
      return;
    }
    const from = { ...this.position };
    const travel = { t: 0 };
    await gsap.to(travel, {
      t: 1,
      duration: 0.6,
      ease: 'expo.inOut',
      onUpdate: () => {
        this.position.x = lerp(from.x, this.pointer.x, travel.t);
        this.position.y = lerp(from.y, this.pointer.y, travel.t);
      },
    });
    this.start();
  }

  /** Draws the dot toward a point: `strength` 1 holds it there. `size` also sets its diameter. */
  pullTo({ x, y }: Point, strength: number, size: number | null = null) {
    this.pull = { x, y, strength, size };
  }

  release() {
    this.pull = null;
  }

  /** Moves and draws the dot. Call once per frame. */
  frame() {
    if (this.free) {
      if (this.stale) {
        this.stale = false;
        this.look(document.elementFromPoint(this.pointer.x, this.pointer.y));
      }
      const { pull, pointer, position } = this;
      const goalX = pull ? lerp(pointer.x, pull.x, pull.strength) : pointer.x;
      const goalY = pull ? lerp(pointer.y, pull.y, pull.strength) : pointer.y;
      position.x += (goalX - position.x) * follow(0.18);
      position.y += (goalY - position.y) * follow(0.18);
    }
    this.draw();
  }

  private draw() {
    const { position, over, free } = this;
    const size = this.pull?.size ?? null;
    const ringed = free && over !== 'nothing' && size === null;
    const ringGoal = ringed ? (over === 'card' ? CARD_RING : 1) : 0;
    this.ringScale += (ringGoal - this.ringScale) * follow(0.2);

    const diameter = size ?? (ringed ? DOT_IN_RING : DOT);
    this.dotScale += (diameter / DOT - this.dotScale) * follow(size === null ? 0.2 : 0.3);

    const visible = !free || this.inWindow ? 1 : 0;
    const scale = visible * (this.pressed && free ? 0.8 : 1);
    this.el.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
    this.dot.style.transform = `scale(${(this.shown.scale * this.dotScale * scale).toFixed(4)})`;
    this.ring.style.transform = `scale(${(this.ringScale * scale).toFixed(4)})`;
    this.ring.style.opacity = (Math.min(1, this.ringScale) * visible).toFixed(3);
    this.ring.classList.toggle('is-drag', over === 'card');
  }

  private look(target: Element | null) {
    if (target?.closest(CONTROLS)) this.over = 'control';
    else if (target?.closest('.card')) this.over = 'card';
    else this.over = 'nothing';
  }

  private listen() {
    const passive = { passive: true };
    const root = document.documentElement;
    const setInWindow = (inWindow: boolean) => () => {
      this.inWindow = inWindow;
    };
    const setPressed = (pressed: boolean) => () => {
      this.pressed = pressed;
    };
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch') return;
        this.pointer.x = event.clientX;
        this.pointer.y = event.clientY;
        this.inWindow = true;
        this.look(event.target as Element | null);
      },
      passive,
    );
    window.addEventListener(
      'scroll',
      () => {
        this.stale = true;
      },
      passive,
    );
    window.addEventListener('pointerdown', setPressed(true), passive);
    window.addEventListener('pointerup', setPressed(false), passive);
    window.addEventListener('pointercancel', setPressed(false), passive);
    window.addEventListener('blur', setInWindow(false));
    root.addEventListener('pointerleave', setInWindow(false));
    root.addEventListener('pointerenter', setInWindow(true));
  }
}
