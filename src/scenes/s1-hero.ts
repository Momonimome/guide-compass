import gsap from 'gsap';
import { split } from '../ui/split';
import { hero } from './poses';
import { scrubbed } from './make';
import { Orbit } from '../ui/orbit';
import type { Ctx, Scene } from './types';
import type { Pose } from '../gl/stage';

/**
 * The drop-in: the Compass falls into frame from above on its chain (gravity), the chain
 * catches it with a small bounce, the catch kicks a pendulum swing, and the twist it came
 * in with unwinds. All damped, all over by INTRO_T seconds. intro.t runs 0..INTRO_T.
 */
export const INTRO_T = 4.6;
const FALL = 0.72;
export const intro = { t: 0 };
const D = Math.PI / 180;

/** Rise (mm) that puts the whole pendant above the top of the viewport. */
export function heroDrop(ctx: Ctx) {
  const p = hero(ctx);
  const viewMm = (2 * p.dist * Math.tan(14 * D));
  return p.sy * viewMm + 48;
}

function introPose(ctx: Ctx, t: number) {
  if (t >= INTRO_T) return { drop: 0, swing: 0, twist: 0 };
  const fade = 1 - smooth((t - (INTRO_T - 1.2)) / 1.2);
  if (t < FALL) {
    const u = t / FALL;
    return { drop: heroDrop(ctx) * (1 - u * u), swing: 0, twist: 26 * D * Math.cos((2 * Math.PI * t) / 2.4) * Math.exp(-t / 1.25) };
  }
  const c = t - FALL;
  return {
    drop: -4.5 * Math.exp(-c / 0.2) * Math.sin((2 * Math.PI * c) / 0.48),
    swing: 8 * D * Math.exp(-c / 1.25) * Math.sin((2 * Math.PI * c) / 1.7) * fade,
    twist: 26 * D * Math.cos((2 * Math.PI * t) / 2.4) * Math.exp(-t / 1.25) * fade,
  };
}
/** The intro's current drop, swing and twist (all 0 once it has finished). */
export const introOffsets = (ctx: Ctx) => introPose(ctx, intro.t);
const seg01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

export function setupHero(ctx: Ctx): Scene & { playIntro(quiet?: boolean): Promise<void> } {
  const el = document.querySelector<HTMLElement>('.s1')!;
  const look = el.querySelector<HTMLElement>('.hero__line--look')!;
  const with_ = el.querySelector<HTMLElement>('.hero__title .hero__line--with')!;
  const outline = el.querySelector<HTMLElement>('.hero__line--outline')!;
  const inn = el.querySelector<HTMLElement>('.hero__line--in')!;
  const tag = el.querySelector<HTMLElement>('.hero__tag')!;
  const lines = [look, with_, outline, inn];
  // Phones: the tagline hangs under the Compass on a curve and swings with it, instead of
  // sitting in the page and scrolling up across it. The paragraph stays for screen readers.
  const orbit = ctx.phone
    ? new Orbit({ bottom: [{ text: 'Your north. ' }, { text: 'Your calling.', italic: true }], size: [15, 22], gap: 14 })
    : null;
  if (orbit) tag.classList.add('vh');
  // Calm: nothing is written in; the curve fades in with the other labels instead.
  const appear = { v: ctx.calm ? 0 : 1 };
  const chars = lines.map((l) => split(l));
  gsap.set(chars.flat(), { yPercent: 110, rotate: 4 });
  // Text fades with opacity (it stays readable to screen readers); the rows with autoAlpha,
  // so their controls cannot be reached while hidden.
  gsap.set(tag, { opacity: 0 });
  gsap.set(['.toprow', '.bottomrow'], { autoAlpha: 0 });

  const { tl, st } = scrubbed(el, { start: 'top top', end: () => 'bottom top' });
  // On scroll the lines drift up at different rates and are gone by 60% of the scene.
  tl.to(look, { y: () => -0.08 * ctx.vh, duration: 1 }, 0)
    .to([with_, outline], { y: () => -0.14 * ctx.vh, duration: 1 }, 0)
    .to(inn, { y: () => -0.2 * ctx.vh, duration: 1 }, 0)
    .fromTo([...lines, tag], { opacity: 1 }, { opacity: 0, duration: 0.25, immediateRender: false }, 0.35);

  /** quiet: no drop-in (calm mode, or coming back mid-page after a rotation). */
  function playIntro(quiet = false): Promise<void> {
    return new Promise((done) => {
      const t = gsap.timeline({ onComplete: () => done() });
      // Headline characters rise from behind their line masks.
      chars.forEach((c, i) => {
        t.to(c, { yPercent: 0, rotate: 0, duration: 1.0, ease: 'expo.out', stagger: 0.03 }, i === 2 ? 0.1 : [0, 0.1, 0.1, 0.2][i]);
      });
      if (ctx.calm || quiet) {
        // No fall and no swing. The Compass is already at rest and fades in.
        intro.t = INTRO_T;
        t.fromTo('canvas.stage', { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power1.out', clearProps: 'opacity' }, 0);
        t.to(appear, { v: 1, duration: 0.6, ease: 'power2.out' }, 0.4);
      } else {
        intro.t = 0;
        t.to(intro, { t: INTRO_T, duration: INTRO_T, ease: 'none' }, 0);
      }
      // Micro-labels fade in 0.4s later.
      t.to(tag, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 0.4)
        .to(['.toprow', '.bottomrow'], { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, 0.4);
    });
  }

  return {
    id: 's1',
    el,
    st,
    progress: () => tl.progress(),
    pose(_p: number, out: Pose) {
      Object.assign(out, hero(ctx));
      const i = introPose(ctx, intro.t);
      out.drop = i.drop;
      out.swing = i.swing;
      out.yaw += i.twist;
    },
    canvas: () => true,
    theme: () => 'dark',
    start: () => 0,
    update(p) {
      if (!orbit) return;
      const o = (1 - seg01((p - 0.35) / 0.25)) * appear.v;
      if (o <= 0 || !ctx.stage.isEnabled) { orbit.hide(); return; }
      // Written in once the chain has caught the Compass.
      const k = seg01((intro.t - FALL - 0.1) / 1.3);
      const c = ctx.stage.caseScreen();
      orbit.set(c.x, c.y, c.r, ctx.stage.tilt, k, o);
    },
    playIntro,
  };
}
