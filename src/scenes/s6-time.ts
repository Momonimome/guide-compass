import { find, findAll } from '../lib/dom';
import { clamp, ease, span } from '../lib/math';
import { ClearOfRows, pageMargin } from '../ui/rows';
import { timeBand, timePose } from './poses';
import { scrubbed } from './scrub';
import type { Scene, SceneContext } from './types';

/** The black circle has covered the screen by this point. */
const IS_DARK = 0.12;
/** Anton's capital height as a share of its font size. */
const CAP_HEIGHT = 0.86;

/**
 * S6 · Time. A black circle grows from the pointer over the bone field, then the camera tracks
 * along the chain. TIME is set across the full width: T and M stand behind the chain, I and E
 * in front of it, on a second layer above the canvas.
 */
export function timeScene(ctx: SceneContext): Scene {
  const el = find('.s6');
  const field = find('.s6__field', el);
  const copy = find('.s6__copy', el);
  const back = find('.s6__word', el);
  const frontLayer = find('.front');
  const front = find('.s6__word', frontLayer);

  const { track, timeline } = scrubbed(ctx, 's6', el, {
    pin: true,
    end: () => `+=${ctx.scrollLength(200)}`,
  });
  timeline.fromTo(
    copy.children,
    { opacity: 0, y: 24 },
    { opacity: 1, y: 0, duration: 0.1, stagger: 0.03, ease: 'expo.out' },
    0.14,
  );

  /** Sets TIME as large as its band allows. Spare width goes between the letters. */
  const setWordSize = () => {
    const band = timeBand(ctx);
    const room = ctx.vw - 2 * pageMargin(ctx.vw);
    back.style.fontSize = '100px';
    const width = findAll('.l', back).reduce((sum, letter) => sum + letter.offsetWidth, 0);
    const size = Math.min((100 * room) / width, band.height / CAP_HEIGHT);
    for (const word of [back, front]) {
      word.style.fontSize = `${size.toFixed(1)}px`;
      word.style.top = `${band.centre.toFixed(1)}px`;
    }
  };
  setWordSize();
  const word = new ClearOfRows(el, [back], ctx);

  let origin: { x: number; y: number } | null = null;
  let clip = '';
  const growField = (p: number) => {
    // The circle starts wherever the pointer is when the scene begins, and stays there.
    if (p <= 0) origin = null;
    else origin ??= ctx.cursor.fine ? { ...ctx.cursor.position } : { x: ctx.vw / 2, y: ctx.vh / 2 };
    const { x, y } = origin ?? { x: 0, y: 0 };
    const farthest = Math.hypot(Math.max(x, ctx.vw - x), Math.max(y, ctx.vh - y));
    const r = farthest * ease.quartInOut(span(p, 0, IS_DARK));
    const next = `circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
    if (next !== clip) field.style.clipPath = clip = next;
  };

  return {
    ...track,
    theme: (p) => (p < IS_DARK ? 'light' : 'dark'),
    // Past the black circle, where the copy has faded in.
    landing: () => track.trigger.start + 0.25 * (track.trigger.end - track.trigger.start),
    showsStage: (p) => p >= IS_DARK,
    pose: (p, out) => timePose(ctx, p, out),
    update(p) {
      growField(p);
      const isDark = p >= IS_DARK;
      el.classList.toggle('is-dark', isDark);

      // The front layer is fixed, so it is moved by hand while the section is not pinned.
      const { start, end } = track.trigger;
      const offset = clamp(ctx.scroll, start, end) - ctx.scroll;
      const visible = isDark && Math.abs(offset) < ctx.vh;
      frontLayer.style.visibility = visible ? 'visible' : 'hidden';
      if (!visible) return;
      frontLayer.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      word.update(offset);
      front.style.opacity = copy.style.opacity = back.style.opacity;
    },
    resize() {
      setWordSize();
      word.measure();
    },
  };
}
