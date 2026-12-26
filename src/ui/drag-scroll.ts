import gsap from 'gsap';
import { clamp } from '../lib/math';

interface DragScrollOptions {
  /** Whether a release glides on, or simply stops. */
  glides: boolean;
  /** Page pixels scrolled per pixel dragged. */
  ratio(): number;
  /** The scroll positions at the two ends of the row. */
  range(): { start: number; end: number };
  jumpTo(y: number): void;
}

/** How far a release glides: milliseconds of its speed at that moment. */
const GLIDE_MS = 380;
/** A pointer that has not moved for this long is being held still. */
const STILL_MS = 60;

interface Drag {
  id: number;
  x: number;
  scroll: number;
  lastX: number;
  lastTime: number;
  /** In px per millisecond, smoothed. */
  speed: number;
}

/**
 * Dragging the row sideways, with a mouse or a finger, scrolls the page, which moves the row.
 * The scroll position stays the only source of truth, so wheel, keys and dragging can be mixed
 * freely.
 */
export function dragToScroll(row: HTMLElement, options: DragScrollOptions) {
  const { glides, ratio, range, jumpTo } = options;
  let drag: Drag | null = null;

  const withinRow = (y: number) => {
    const { start, end } = range();
    return clamp(y, start, end);
  };

  const glide = { y: 0 };
  const stopGliding = () => gsap.killTweensOf(glide);
  window.addEventListener('wheel', stopGliding, { passive: true });
  window.addEventListener('pointerdown', stopGliding, { passive: true });
  window.addEventListener('keydown', stopGliding);

  row.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    if ((event.target as Element).closest('a, button')) return;
    drag = {
      id: event.pointerId,
      x: event.clientX,
      scroll: withinRow(window.scrollY),
      lastX: event.clientX,
      lastTime: event.timeStamp,
      speed: 0,
    };
    row.setPointerCapture(event.pointerId);
  });

  row.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id) return;
    const elapsed = Math.max(1, event.timeStamp - drag.lastTime);
    drag.speed = 0.8 * drag.speed + 0.2 * ((event.clientX - drag.lastX) / elapsed);
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;
    jumpTo(withinRow(drag.scroll - (event.clientX - drag.x) * ratio()));
  });

  row.addEventListener('pointerup', (event) => {
    if (event.pointerId !== drag?.id) return;
    const speed = event.timeStamp - drag.lastTime > STILL_MS ? 0 : drag.speed;
    drag = null;
    if (!glides || speed === 0) return;
    glide.y = window.scrollY;
    gsap.to(glide, {
      y: withinRow(glide.y - speed * GLIDE_MS * ratio()),
      duration: 0.9,
      ease: 'power2.out',
      onUpdate: () => jumpTo(glide.y),
    });
  });

  // The browser has taken the finger over, to scroll the page itself.
  row.addEventListener('pointercancel', () => {
    drag = null;
  });
}
