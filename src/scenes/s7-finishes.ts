import gsap from 'gsap';
import { SCALE_35 } from '../gl/dimensions';
import { find } from '../lib/dom';
import { clamp01, span } from '../lib/math';
import { isNarrow } from '../lib/viewport';
import { initFinishControls } from '../ui/finish-controls';
import { ClearOfRows } from '../ui/rows';
import { finishesPose } from './poses';
import { scrubbed } from './scrub';
import type { ProductSize, Scene, SceneContext } from './types';

/** Gap between the case and the ruler beside it, in px. */
const RULER_GAP = { phone: 14, wide: 44 };

/**
 * S7 · Finishes. The Compass turns upright out of S6 with its lid opening. A finish change is
 * a turn to edge-on and back, with the metal swapped at the moment it cannot be seen.
 */
export function finishesScene(ctx: SceneContext, size: ProductSize): Scene {
  const { stage } = ctx;
  const el = find('.s7');
  const ruler = find('.ruler', el);
  const rulerValue = find('.ruler__v', ruler);
  const text = new ClearOfRows(
    el,
    [find('.s7__title', el), find('.s7__finishes', el), find('.s7__controls', el)],
    ctx,
  );

  const { track } = scrubbed(ctx, 's7', el, { start: 'top bottom', end: () => 'top top' });
  const landing = () => track.trigger.end;
  text.showOnFocus(() => ctx.jumpTo(landing()));

  /** One movement at a time: input is ignored while the Compass is turning. */
  let turning = false;
  const finished = () => {
    turning = false;
  };

  const offset = () => landing() - ctx.scroll;
  const controls = initFinishControls(el, {
    onFinish(id) {
      if (turning) return false;
      turning = true;
      gsap
        .timeline({ onComplete: finished })
        .to(stage.turn, { spin: Math.PI / 2, duration: 0.45, ease: 'power3.in' })
        .add(() => stage.setFinish(id))
        .to(stage.turn, { spin: 0, duration: 0.45, ease: 'power3.out' });
      return true;
    },
    onFlip(back) {
      if (turning) return false;
      turning = true;
      gsap.to(stage.turn, {
        flip: back ? Math.PI : 0,
        duration: Math.abs(offset()) > ctx.vh ? 0 : 1.1, // out of sight after a jump
        ease: 'power3.inOut',
        onComplete: finished,
      });
      return true;
    },
    onSize(mm) {
      gsap.to(size, {
        mm,
        scale: mm === 35 ? SCALE_35 : 1,
        duration: 0.6,
        ease: 'power3.inOut',
        overwrite: true,
        onUpdate: () => {
          rulerValue.textContent = String(Math.round(size.mm));
        },
      });
      return true;
    },
  });

  /** The ruler stands beside the case, exactly as tall, while the scene is at rest. */
  const placeRuler = (top: number) => {
    // Seen from the back, the lid lies where the ruler was.
    const opacity = clamp01(1 - Math.abs(top) / (ctx.vh * 0.3)) * (1 - stage.backShare);
    ruler.style.opacity = opacity.toFixed(3);
    if (opacity === 0 || !stage.isEnabled) return;
    const { x, y, r } = stage.caseScreen();
    const gap = ctx.phone ? RULER_GAP.phone : RULER_GAP.wide;
    const left = Math.min(ctx.vw - 60, x + r + gap);
    ruler.style.height = `${(2 * r).toFixed(1)}px`;
    ruler.style.transform = `translate3d(${left.toFixed(1)}px, ${(y - r - top).toFixed(1)}px, 0)`;
  };

  return {
    ...track,
    theme: () => 'dark',
    landing,
    showsStage: () => true,
    pose(p, out) {
      finishesPose(ctx, p, out);
      out.scale = size.scale;
    },
    update() {
      const top = offset();
      // Every other scene shows the Compass from the front.
      if (Math.abs(top) > ctx.vh / 2) controls.showFront();
      if (Math.abs(top) > ctx.vh) return;
      // On narrow screens the controls lie below the Compass, and are gone before they cross it.
      text.update(top, isNarrow(ctx) ? 1 - span(-top / ctx.vh, 0.02, 0.13) : 1);
      placeRuler(top);
    },
    resize: () => text.measure(),
  };
}
