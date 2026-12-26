import { findAll } from '../lib/dom';
import { follow } from '../lib/frame';
import { clamp } from '../lib/math';

/** The magnet: how near the pointer must be to a pill, and how far the pill will lean, in px. */
const REACH = 60;
const LEAN = 8;

interface Pill {
  el: HTMLElement;
  x: number;
  y: number;
}

/**
 * Pill buttons. The hover fill grows from the point where the pointer came in, and with
 * `magnetic` each pill leans toward a nearby pointer. Returns the magnet's per-frame step.
 */
export function initPills(magnetic: boolean): () => void {
  const pills = findAll('.pill').map((el): Pill => ({ el, x: 0, y: 0 }));
  for (const { el } of pills) fillFromPointer(el);
  if (!magnetic) return () => {};

  let pointer: { x: number; y: number } | null = null;
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'mouse') pointer = { x: event.clientX, y: event.clientY };
    },
    { passive: true },
  );

  return () => {
    if (!pointer) return;
    // All reads, then all writes: one layout for the whole frame, not one for each pill.
    const rects = pills.map(({ el }) => el.getBoundingClientRect());
    const k = follow(0.2);
    pills.forEach((pill, i) => {
      const goal = lean(rects[i], pill, pointer as { x: number; y: number });
      const settled = Math.abs(goal.x - pill.x) + Math.abs(goal.y - pill.y) < 0.02;
      if (settled) return;
      pill.x += (goal.x - pill.x) * k;
      pill.y += (goal.y - pill.y) * k;
      const home = Math.abs(pill.x) + Math.abs(pill.y) < 0.02;
      pill.el.style.translate = home ? '' : `${pill.x.toFixed(2)}px ${pill.y.toFixed(2)}px`;
    });
  };
}

/** How far a pill should lean for a pointer at `to`. `rect` includes its current lean. */
function lean(rect: DOMRect, { x, y }: Pill, to: { x: number; y: number }) {
  const onScreen = rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
  if (!onScreen) return { x: 0, y: 0 };
  const [left, right, top, bottom] = [rect.left - x, rect.right - x, rect.top - y, rect.bottom - y];
  const gapX = to.x - clamp(to.x, left, right);
  const gapY = to.y - clamp(to.y, top, bottom);
  const nearness = 1 - Math.hypot(gapX, gapY) / REACH;
  if (nearness <= 0) return { x: 0, y: 0 };
  const dx = to.x - (left + right) / 2;
  const dy = to.y - (top + bottom) / 2;
  const distance = Math.hypot(dx, dy) || 1;
  const amount = (Math.min(LEAN, distance * 0.25) * nearness) / distance;
  return { x: dx * amount, y: dy * amount };
}

function fillFromPointer(el: HTMLElement) {
  const startAt = (event: PointerEvent) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    // A quick pointer is already far away when it reports leaving. The fill starts at the edge
    // it crossed, or it would no longer cover a pill that stays filled.
    el.style.setProperty('--fx', `${clamp(event.clientX - left, 0, width)}px`);
    el.style.setProperty('--fy', `${clamp(event.clientY - top, 0, height)}px`);
  };
  el.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    startAt(event);
    el.classList.add('is-hot');
  });
  el.addEventListener('pointerleave', (event) => {
    startAt(event);
    el.classList.remove('is-hot');
  });
}
