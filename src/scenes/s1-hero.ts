import gsap from 'gsap';
import { viewHeight } from '../gl/pose';
import { find } from '../lib/dom';
import { span } from '../lib/math';
import { Orbit } from '../ui/orbit';
import { split } from '../ui/split';
import { CATCH_AT, DROP_SECONDS, type DropIn, dropIn } from './drop-in';
import { heroPose } from './poses';
import { scrubbed } from './scrub';
import type { Scene, SceneContext } from './types';

/** The headline and tagline fade over this part of the scene. */
const FADE = { from: 0.45, to: 0.72 };

export interface HeroScene extends Scene {
  /** Plays the opening. `quiet` skips the fall, for a visitor who is coming back mid-page. */
  playIntro(quiet: boolean): Promise<void>;
  /** The drop-in's current offsets. All zero once it is over. */
  dropIn(): DropIn;
}

/**
 * S1 · Look within. The Compass drops in on its chain and hangs in front of the headline,
 * swaying a little and turning toward the pointer.
 */
export function heroScene(ctx: SceneContext): HeroScene {
  const el = find('.s1');
  const look = find('.hero__line--look', el);
  const within = find('.hero__title .hero__line--with', el);
  const outline = find('.hero__line--outline', el);
  const last = find('.hero__line--in', el);
  const tag = find('.hero__tag', el);
  const lines = [look, within, outline, last];

  // On phones the tagline hangs under the Compass on a curve and swings with it. The
  // paragraph stays in the page for screen readers.
  const orbit = ctx.phone
    ? new Orbit({
        bottom: [{ text: 'Your north. ' }, { text: 'Your calling.', italic: true }],
        size: [15, 22],
        gap: 14,
      })
    : null;
  if (orbit) tag.classList.add('vh');

  /** Seconds into the drop-in, and the curved tagline's own fade for the calm version. */
  const intro = { time: 0, tagline: ctx.calm ? 0 : 1 };
  const letters = lines.map((line) => split(line));

  // Text is hidden with opacity, so screen readers can still reach it. The fixed rows use
  // autoAlpha: their controls must not be reachable while they cannot be seen.
  gsap.set(letters.flat(), { yPercent: 110, rotate: 4 });
  gsap.set(tag, { opacity: 0 });
  gsap.set(['.toprow', '.bottomrow'], { autoAlpha: 0 });

  const { track, timeline } = scrubbed(ctx, 's1', el, { end: () => 'bottom top', sized: true });
  timeline
    .to(look, { y: () => -0.08 * ctx.vh, duration: 1 }, 0)
    .to([within, outline], { y: () => -0.14 * ctx.vh, duration: 1 }, 0)
    .to(last, { y: () => -0.2 * ctx.vh, duration: 1 }, 0)
    .fromTo(
      [...lines, tag],
      { opacity: 1 },
      { opacity: 0, duration: FADE.to - FADE.from, immediateRender: false },
      FADE.from,
    );

  /** High enough to start with the whole pendant above the screen. */
  const dropHeight = () => {
    const { sy, dist } = heroPose(ctx);
    return sy * viewHeight(dist) + 48;
  };
  const currentDropIn = () => dropIn(intro.time, dropHeight());

  async function playIntro(quiet: boolean) {
    const opening = gsap.timeline();
    const starts = [0, 0.1, 0.1, 0.2]; // LOOK, WITH and its outline together, IN
    letters.forEach((line, i) => {
      opening.to(
        line,
        { yPercent: 0, rotate: 0, duration: 1, ease: 'expo.out', stagger: 0.03 },
        starts[i],
      );
    });
    opening
      .to(tag, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 0.4)
      .to(['.toprow', '.bottomrow'], { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, 0.4);

    if (ctx.calm || quiet) {
      intro.time = DROP_SECONDS;
      opening
        .fromTo(
          ctx.stage.canvas,
          { opacity: 0 },
          { opacity: 1, duration: 0.8, ease: 'power1.out', clearProps: 'opacity' },
          0,
        )
        .to(intro, { tagline: 1, duration: 0.6, ease: 'power2.out' }, 0.4);
    } else {
      opening.fromTo(
        intro,
        { time: 0 },
        { time: DROP_SECONDS, duration: DROP_SECONDS, ease: 'none' },
        0,
      );
    }
    await opening;
  }

  return {
    ...track,
    theme: () => 'dark',
    landing: () => 0,
    showsStage: () => true,
    pose(_p, out) {
      Object.assign(out, heroPose(ctx));
      const { drop, swing, twist } = currentDropIn();
      out.drop = drop;
      out.swing = swing;
      out.yaw += twist;
    },
    update(p) {
      if (!orbit) return;
      const opacity = (1 - span(p, FADE.from, FADE.to)) * intro.tagline;
      if (opacity <= 0 || !ctx.stage.isEnabled) {
        orbit.hide();
        return;
      }
      // Written in once the chain has caught the Compass.
      const written = span(intro.time, CATCH_AT + 0.1, CATCH_AT + 1.4);
      orbit.draw(ctx.stage.caseScreen(), { turn: ctx.stage.tilt, written, opacity });
    },
    playIntro,
    dropIn: currentDropIn,
  };
}
