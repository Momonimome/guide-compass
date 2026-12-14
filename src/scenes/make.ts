import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * A scroll-scrubbed scene: one timeline of duration 1 (positions are fractions of the
 * scene), driven by a ScrollTrigger with scrub 0.8. It plays backwards exactly as forwards.
 */
export function scrubbed(el: HTMLElement, opts: { pin?: boolean; start?: string; end: () => string | number }) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  tl.to({}, { duration: 1 }, 0);
  const st = ScrollTrigger.create({
    trigger: el,
    start: opts.start ?? 'top top',
    end: opts.end,
    pin: opts.pin ?? false,
    pinSpacing: true,
    scrub: 0.8,
    animation: tl,
    invalidateOnRefresh: true,
  });
  return { tl, st };
}

/** Characters rising from behind their masks (y 110% to 0), as a scrubbed span. */
export function riseIn(tl: gsap.core.Timeline, chars: Element[], at: number, dur = 0.06) {
  tl.fromTo(chars, { yPercent: 110, rotate: 4 }, { yPercent: 0, rotate: 0, duration: dur, ease: 'expo.out', stagger: { amount: Math.min(0.04, chars.length * 0.003) } }, at);
}

/** Characters dropping out below their masks. */
export function dropOut(tl: gsap.core.Timeline, chars: Element[], at: number, dur = 0.05) {
  tl.fromTo(chars, { yPercent: 0 }, { yPercent: 110, duration: dur, ease: 'power2.in', stagger: { amount: Math.min(0.03, chars.length * 0.002) }, immediateRender: false }, at);
}
