import gsap from 'gsap';
import { find, findAll } from '../lib/dom';
import { clamp, lerp, span } from '../lib/math';
import { isNarrow } from '../lib/viewport';
import { dragRow } from '../ui/drag-row';
import { dragToScroll } from '../ui/drag-scroll';
import { pageMargin } from '../ui/rows';
import { scrubbed } from './scrub';
import type { Scene, SceneContext } from './types';

/** The part of the scene during which the cards travel. */
const TRAVEL = { from: 0.04, length: 0.88 };
/** Odd and even cards drift apart by this share of the viewport's height as they cross. */
const DRIFT = 0.0075;

/**
 * S5 · The object. A bone field, with the 3D canvas off. The row of cards travels from right
 * to left as the page scrolls, and can be dragged too, which simply scrolls the page. On
 * phones the row is a native horizontal scroller with centre snap.
 */
export function objectScene(ctx: SceneContext): Scene {
  const el = find('.s5');
  const row = find('.row', el);
  const strip = find('.row__track', row);
  const cards = findAll('.card', strip);
  const pictures = cards.filter((card) => card.classList.contains('card--img'));
  const counter = find('.s5__n', el);
  // Fetched now, behind the preloader, so that no card arrives empty.
  for (const image of findAll<HTMLImageElement>('img', strip)) image.loading = 'eager';
  const [left, , right] = findAll('.clump', el);
  const travels = !ctx.phone;

  const { track, timeline } = scrubbed(ctx, 's5', el, {
    pin: true,
    end: () => `+=${ctx.scrollLength(travels ? 240 : 110)}`,
    sized: true,
  });

  /** Centre of each card, in px from the left end of the strip. */
  let centres: number[] = [];
  const measure = () => {
    if (travels) {
      // As large as the screen is wide, but never so large that the tallest card and its
      // caption would not fit between the sentence and the counter.
      const byWidth = ctx.vw / (isNarrow(ctx) ? 900 : 1280);
      const byHeight = (ctx.vh * 0.5 - 96) / 440;
      el.style.setProperty('--k', clamp(Math.min(byWidth, byHeight), 0.45, 1.4).toFixed(3));
    }
    centres = cards.map((card) => card.offsetLeft + card.offsetWidth / 2);
  };
  measure();

  // The headline's letters drift apart into three clumps, and close again at the end.
  timeline
    .fromTo(left, { x: 0 }, { x: '-0.35em', duration: 0.2, ease: 'power2.out' }, 0)
    .fromTo(right, { x: 0 }, { x: '0.35em', duration: 0.2, ease: 'power2.out' }, 0)
    .to([left, right], { x: 0, duration: 0.15, ease: 'power2.inOut' }, 0.85);

  // From margin to margin. A row that fits the screen stands still in the middle of it.
  const spare = () => ctx.vw - strip.scrollWidth;
  const from = () => Math.max(pageMargin(ctx.vw), spare() / 2);
  const to = () => Math.min(from(), spare() - pageMargin(ctx.vw));
  if (travels) {
    timeline.fromTo(
      strip,
      { x: from },
      { x: to, duration: TRAVEL.length, ease: 'none' },
      TRAVEL.from,
    );
  }

  const stripX = () => (travels ? Number(gsap.getProperty(strip, 'x')) : -row.scrollLeft);

  /** The scroll positions between which the cards travel. */
  const range = () => {
    const { start, end } = track.trigger;
    return {
      start: lerp(start, end, TRAVEL.from),
      end: lerp(start, end, TRAVEL.from + TRAVEL.length),
    };
  };

  if (travels) {
    keepFocusInView();
    dragToScroll(row, {
      glides: !ctx.calm,
      ratio: () => (range().end - range().start) / Math.max(ctx.vw / 4, from() - to()),
      range,
      jumpTo: ctx.jumpTo,
    });
  } else {
    dragRow(row);
  }

  /** Tabbing to a link on a card that is off screen scrolls the page until it is centred. */
  function keepFocusInView() {
    strip.addEventListener('focusin', (event) => {
      const target = event.target as Element;
      // Only for the keyboard: moving the row under a mouse press would lose the click.
      if (!target.matches(':focus-visible')) return;
      const index = cards.findIndex((card) => card.contains(target));
      if (index < 0) return;
      const progress = span(centres[index], ctx.vw / 2 - from(), ctx.vw / 2 - to());
      const { start, end } = range();
      // A frame later, after the browser's own scroll to the focused element.
      requestAnimationFrame(() => ctx.jumpTo(lerp(start, end, progress)));
    });
  }

  let shown = -1;
  let last = Number.NaN;
  return {
    ...track,
    theme: () => 'light',
    landing: () => track.trigger.start,
    update(p) {
      if (!track.trigger.isActive && p === last) return;
      last = p;
      const x = stripX();
      const middle = ctx.vw / 2;
      // The eye moves along the row as it passes, from the first card to the last.
      const through = span(p, TRAVEL.from, TRAVEL.from + TRAVEL.length);
      const eye = travels
        ? lerp(from() + centres[0], to() + (centres.at(-1) ?? 0), through)
        : middle;
      let nearest = 0;
      let distance = Number.POSITIVE_INFINITY;
      cards.forEach((card, i) => {
        const offset = x + centres[i] - middle;
        if (travels) {
          const side = i % 2 ? -1 : 1;
          const drift = side * DRIFT * ctx.vh * clamp(offset / middle, -1, 1);
          card.style.translate = `0 ${drift.toFixed(2)}px`;
        }
        const picture = pictures.indexOf(card);
        const fromEye = Math.abs(x + centres[i] - eye);
        if (picture >= 0 && fromEye < distance) {
          distance = fromEye;
          nearest = picture;
        }
      });
      if (nearest !== shown) {
        shown = nearest;
        counter.textContent = String(nearest + 1);
      }
    },
    resize() {
      measure();
      last = Number.NaN;
    },
  };
}
