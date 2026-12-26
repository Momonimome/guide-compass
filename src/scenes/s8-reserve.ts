import gsap from 'gsap';
import { CASE_RADIUS, DIAL_RADIUS } from '../gl/dimensions';
import { find } from '../lib/dom';
import { span } from '../lib/math';
import { Orbit } from '../ui/orbit';
import { ClearOfRows } from '../ui/rows';
import { split } from '../ui/split';
import { reservePose } from './poses';
import { scrubbed } from './scrub';
import type { ProductSize, Scene, SceneContext } from './types';

/** Distances from the pointer to the enamel dot, in px. */
const PULL_WITHIN = 120;
const LOCK_WITHIN = 30;
const RELEASE_BEYOND = 160;

/** The ring is drawn 100px wide and scaled. */
const RING_SIZE = 100;

/**
 * S8 · Reserve. Near the enamel dot the cursor is pulled toward it, and close by it locks on
 * at exactly the dot's size: the visitor has become the dot. The dome flashes, a ring crosses
 * the dial, and YOU ARE HERE rises. The form works throughout, aligned or not.
 */
export function reserveScene(ctx: SceneContext, size: ProductSize): Scene {
  const { stage, cursor } = ctx;
  const el = find('.s8');
  const ring = find<SVGSVGElement>('.s8__ring', el);
  const title = find('.s8__title', el);
  const letters = split(title);
  gsap.set(letters, { yPercent: 110 });
  gsap.set(title, { visibility: 'visible' });

  // The line before alignment hangs under the Compass on a curve, as the hero's does on
  // phones. The paragraph stays in the page for screen readers.
  find('.s8__before', el).classList.add('vh');
  const line = new Orbit({
    bottom: [{ text: 'You are already ' }, { text: 'guide', italic: true }, { text: 'd.' }],
    size: [14, 28],
    gap: ctx.phone ? 14 : 18,
    span: 0.6, // a gentle curve under the case, not a wrap around its sides
  });
  const lineShown = { amount: 1 };

  const blocks = new ClearOfRows(el, [find('.s8__text', el), find('.reserve', el)], ctx);
  const { track } = scrubbed(ctx, 's8', el, { start: 'top bottom', end: () => 'top top' });
  const landing = () => track.trigger.end;
  blocks.showOnFocus(() => ctx.jumpTo(landing()));

  /** The section's top edge on screen: 0 at rest, negative once the footer is entering. */
  const offset = () => track.trigger.end - ctx.scroll;
  /** The lid starts to close as soon as the footer enters, and alignment ends with it. */
  const lidIsOpen = () => offset() > -0.02 * ctx.vh;

  let aligned = false;
  let swap: gsap.core.Timeline | null = null;
  function align(on: boolean) {
    if (on === aligned) return;
    aligned = on;
    swap?.kill();
    swap = gsap.timeline();
    if (!on) {
      swap
        .to(letters, { yPercent: 110, duration: 0.35, ease: 'power2.in', stagger: 0.01 }, 0)
        .to(lineShown, { amount: 1, duration: 1, ease: 'power2.out' }, 0.2);
      return;
    }
    stage.flash();
    sendRing();
    swap
      .to(lineShown, { amount: 0, duration: 0.45, ease: 'power2.in' }, 0)
      .to(letters, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.03 }, 0.2);
  }

  /** A ring grows out of the dot, wherever it has leaned, and settles on the dial's edge. */
  function sendRing() {
    const top = offset();
    const from = stage.dotScreen();
    const to = stage.caseScreen();
    const dial = (to.r * DIAL_RADIUS) / CASE_RADIUS;
    gsap.fromTo(
      ring,
      { x: from.x, y: from.y - top, scale: (2 * from.r) / RING_SIZE, opacity: 0.9 },
      {
        x: to.x,
        y: to.y - top,
        scale: (2 * dial) / RING_SIZE,
        opacity: 0,
        duration: 0.9,
        ease: 'power2.out',
      },
    );
  }

  /** Draws the cursor to the dot, and locks and releases it. */
  function guideCursor() {
    if (!cursor.free) return;
    const dot = stage.dotScreen();
    const distance = Math.hypot(cursor.pointer.x - dot.x, cursor.pointer.y - dot.y);
    if (distance < LOCK_WITHIN || (aligned && distance <= RELEASE_BEYOND)) {
      cursor.pullTo(dot, 1, 2 * dot.r);
      align(true);
      return;
    }
    align(false);
    if (distance < PULL_WITHIN) {
      cursor.pullTo(dot, 0.55 * (1 - span(distance, LOCK_WITHIN, PULL_WITHIN)));
    } else {
      cursor.release();
    }
  }

  // A visitor who comes here with the keyboard has no pointer to align: it happens by itself.
  let byKeyboard = false;
  window.addEventListener('keydown', ({ target }) => {
    if (!(target instanceof HTMLInputElement)) byKeyboard = true;
  });
  window.addEventListener(
    'pointermove',
    () => {
      byKeyboard = false;
    },
    { passive: true },
  );

  // Nor has touch: there, a tap on the Compass plays the same moment.
  window.addEventListener(
    'pointerup',
    (event) => {
      if (event.pointerType === 'mouse' || !stage.isEnabled) return;
      if (track.trigger.progress < 0.95 || !lidIsOpen()) return;
      const { x, y, r } = stage.caseScreen();
      if (Math.hypot(event.clientX - x, event.clientY - y) < r * 1.05) align(true);
    },
    { passive: true },
  );

  return {
    ...track,
    theme: () => 'dark',
    landing,
    showsStage: () => true,
    pose(p, out) {
      reservePose(ctx, p, -offset() / ctx.vh, out);
      out.scale = size.scale;
    },
    update(p) {
      const written = span(p, 0.55, 0.95) * lineShown.amount;
      if (written <= 0 || !stage.isEnabled) line.hide();
      else line.draw(stage.caseScreen(), { turn: stage.tilt, written, opacity: 1 });

      if (offset() < ctx.vh) blocks.update(offset());
      // The footer's full-width GUIDE takes the bottom of the screen, and the row steps aside.
      document.documentElement.classList.toggle('is-end', offset() < -0.15 * ctx.vh);

      if (p <= 0.97 || !lidIsOpen() || !stage.isEnabled) {
        cursor.release();
        if (p < 0.9 || !lidIsOpen()) align(false);
      } else if (byKeyboard) {
        cursor.release();
        align(true);
      } else if (cursor.fine) {
        guideCursor();
      }
    },
    resize: () => blocks.measure(),
  };
}
