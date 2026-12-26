import gsap from 'gsap';
import { basePose } from '../gl/pose';
import { find, findAll } from '../lib/dom';
import { ease, lerp, span } from '../lib/math';
import { split } from '../ui/split';
import { dotPose, emptyPose } from './poses';
import { dropOut, riseIn, scrubbed } from './scrub';
import type { Seal } from './seal';
import type { Scene, SceneContext } from './types';

/** Radius of the visitor's cursor dot, which the red shrinks into. */
const CURSOR_RADIUS = 7;

/** Points in the scene, as progress. */
const RED_IS_FULL = 0.4;
const RED_LETS_GO = 0.65;
/** Calm: the red fades up over a still frame instead of the camera diving into the dot. */
const CALM_FADE = { from: 0.14, to: 0.38 };

/**
 * S4 · The dot. A straight push into the enamel until red fills the screen. There the 3D view
 * is swapped for a flat circle of the same red, which shrinks to the pointer, uncovering S5,
 * until it is the visitor's cursor again.
 */
export function dotScene(ctx: SceneContext, seal: Seal): Scene {
  const el = find('.s4');
  const red = find('.s4__red', el);
  const title = find('.s4__title', el);
  const lines = findAll('.s4__line', title);

  title.setAttribute('aria-label', lines.map((line) => line.textContent?.trim()).join(' '));
  for (const line of lines) line.setAttribute('aria-hidden', 'true');
  const letters = lines.flatMap((line) => split(line));
  gsap.set(letters, { yPercent: 110 });

  const { track, timeline } = scrubbed(ctx, 's4', el, {
    pin: true,
    end: () => `+=${ctx.scrollLength(200)}`,
  });
  riseIn(timeline, letters, 0.42);
  dropOut(timeline, letters, 0.58);

  const showRedFrom = ctx.calm ? CALM_FADE.from : RED_IS_FULL;
  const stillFrame = basePose();
  if (ctx.calm) red.style.opacity = '0';

  /** The red circle at progress `p`: the whole screen, then down to the pointer. */
  const redCircle = (p: number) => {
    const k = ease.quartInOut(span(p, RED_LETS_GO, 1));
    const { vw, vh, cursor } = ctx;
    const to = cursor.fine ? cursor.position : { x: vw / 2, y: vh / 2 };
    return {
      x: lerp(vw / 2, to.x, k),
      y: lerp(vh / 2, to.y, k),
      r: lerp(Math.hypot(vw, vh), CURSOR_RADIUS, k),
    };
  };

  /** Whether the circle has begun to uncover the corners, where the interface sits. */
  const cornersAreClear = (p: number) => {
    const { x, y, r } = redCircle(p);
    return r < Math.hypot(Math.max(x, ctx.vw - x), Math.max(y, ctx.vh - y));
  };

  let clip = '';
  return {
    ...track,
    theme: (p) => (p < RED_IS_FULL ? 'grey' : cornersAreClear(p) ? 'light' : 'red'),
    landing: () => track.trigger.start,
    showsStage: (p) => p < RED_IS_FULL,
    pose(p, out) {
      dotPose(ctx, p, out);
      if (ctx.calm) {
        emptyPose(ctx, 1, stillFrame);
        out.dist = stillFrame.dist;
      }
    },
    update(p) {
      // Once S3 has written the seal, it grows with the dot, turns, and is gone before the red
      // takes over.
      if (seal.written === 1) {
        if (ctx.calm) seal.draw(0, 1 - span(p, 0.02, 0.13));
        else seal.draw(70 * ease.cubicIn(span(p, 0, 0.3)), 1 - span(p, 0.08, 0.28));
      }

      const visible = p >= showRedFrom && p < 0.999;
      red.style.visibility = visible ? 'visible' : 'hidden';
      if (ctx.calm) red.style.opacity = span(p, CALM_FADE.from, CALM_FADE.to).toFixed(3);
      // Opacity, not visibility: the heading stays in the accessibility tree.
      title.style.opacity = p >= RED_IS_FULL && p < RED_LETS_GO + 0.01 ? '1' : '0';
      if (!visible) return;
      const { x, y, r } = redCircle(p);
      const next = `circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
      if (next !== clip) red.style.clipPath = clip = next;
    },
  };
}
