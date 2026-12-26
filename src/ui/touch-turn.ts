import gsap from 'gsap';
import type { Stage } from '../gl/stage';
import { clamp, DEG } from '../lib/math';

const LIMIT = 25 * DEG;

/**
 * On touch, a sideways drag on the Compass turns it a little, and letting go springs it back.
 * `isAllowed` says whether the scene on screen offers it.
 */
export function initTouchTurn(stage: Stage, isAllowed: () => boolean) {
  const passive = { passive: true };
  let drag: { id: number; x: number } | null = null;

  window.addEventListener(
    'pointerdown',
    (event) => {
      if (event.pointerType !== 'touch' || !stage.isEnabled || !isAllowed()) return;
      const { x, y, r } = stage.caseScreen();
      if (Math.hypot(event.clientX - x, event.clientY - y) > r * 1.3) return;
      drag = { id: event.pointerId, x: event.clientX };
      gsap.killTweensOf(stage.turn, 'drag');
    },
    passive,
  );
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerId !== drag?.id) return;
      const share = (event.clientX - drag.x) / stage.size.width;
      stage.turn.drag = clamp(share * Math.PI, -LIMIT, LIMIT);
    },
    passive,
  );
  const release = (event: PointerEvent) => {
    if (event.pointerId !== drag?.id) return;
    drag = null;
    gsap.to(stage.turn, { drag: 0, duration: 1.1, ease: 'elastic.out(1, 0.45)' });
  };
  window.addEventListener('pointerup', release, passive);
  window.addEventListener('pointercancel', release, passive);
}
