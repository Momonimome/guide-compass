import gsap from 'gsap';

/**
 * The share of the remaining distance to cover this frame, for a follower that covers `k` of
 * it per frame at 60 Hz. Corrected for this frame's real length, so the cursor, the pills and
 * the counter move at the same speed on 30, 60, 120 and 240 Hz screens.
 */
export function follow(k: number) {
  const frames = Math.min(6, gsap.ticker.deltaRatio(60));
  return 1 - (1 - k) ** frames;
}

/**
 * Lets the browser draw and answer input before the next piece of a long job. Without these
 * pauses, setting up the 3D would freeze the preloader on a slow phone.
 */
export const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));

/** Resolves on the next animation frame. */
export const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
