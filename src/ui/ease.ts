import gsap from 'gsap';

/**
 * A per-frame lerp factor tuned at 60 Hz, corrected for this frame's real length, so the
 * cursor, pills and counter ease at the same speed on 30, 60, 120 or 240 Hz screens.
 */
export function lerpK(k: number) {
  const r = Math.min(6, gsap.ticker.deltaRatio(60));
  return 1 - Math.pow(1 - k, r);
}
