import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { SceneContext, Track } from './types';

/** Seconds the timelines take to catch up with the page. */
const SMOOTHING = 0.8;

interface ScrubOptions {
  /** Holds the section in place while its timeline plays. */
  pin?: boolean;
  start?: string;
  end: () => string | number;
  /** For a timeline whose values depend on the screen's size: works them out again on a refit. */
  sized?: boolean;
}

/**
 * Ties a timeline to a section's scroll. The timeline lasts exactly 1, so every position and
 * duration in it is a share of the scene, and it plays backwards exactly as it plays forwards.
 * It trails the page a little, except in calm mode, where nothing moves once the page is still.
 */
export function scrubbed(
  { calm }: SceneContext,
  id: string,
  el: HTMLElement,
  { pin = false, start = 'top top', end, sized = false }: ScrubOptions,
): { track: Track; timeline: gsap.core.Timeline } {
  const timeline = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  timeline.to({}, { duration: 1 }, 0);
  const trigger = ScrollTrigger.create({
    trigger: el,
    start,
    end,
    pin,
    scrub: calm ? true : SMOOTHING,
    animation: timeline,
    invalidateOnRefresh: sized,
  });
  return { track: { id, el, trigger, progress: () => timeline.progress() }, timeline };
}

/** Characters rise from behind their masks. */
export function riseIn(timeline: gsap.core.Timeline, chars: Element[], at: number) {
  timeline.fromTo(
    chars,
    { yPercent: 110, rotate: 4 },
    {
      yPercent: 0,
      rotate: 0,
      duration: 0.06,
      ease: 'expo.out',
      stagger: { amount: Math.min(0.04, chars.length * 0.003) },
    },
    at,
  );
}

/** Characters drop back below their masks. */
export function dropOut(timeline: gsap.core.Timeline, chars: Element[], at: number) {
  timeline.fromTo(
    chars,
    { yPercent: 0 },
    {
      yPercent: 110,
      duration: 0.05,
      ease: 'power2.in',
      stagger: { amount: Math.min(0.03, chars.length * 0.002) },
      immediateRender: false,
    },
    at,
  );
}
