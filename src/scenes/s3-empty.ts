import gsap from 'gsap';
import { find, findAll } from '../lib/dom';
import { ease, span } from '../lib/math';
import { emptyPose } from './poses';
import { scrubbed } from './scrub';
import type { Seal } from './seal';
import type { Scene, SceneContext } from './types';

const SVG = 'http://www.w3.org/2000/svg';
const TICKS = 60;

/**
 * S3 · Empty. The camera pushes in until the dial is a field of brushed grey. The parts of an
 * ordinary compass fade on as a faint overlay and are struck off one at a time. They are the
 * only compass markings on the site, and never part of the 3D model.
 */
export function emptyScene(ctx: SceneContext, seal: Seal): Scene {
  const el = find('.s3');
  const ghost = find<SVGSVGElement>('.ghost', el);
  const list = find('.strike', el);
  const words = findAll('.strike span', el);
  const letters = ['w', 'e', 's', 'n'].map((id) => find<SVGElement>(`.ghost__${id}`, ghost));
  const needle = find<SVGElement>('.ghost__needle', ghost);
  const ticks = drawTicks(find<SVGElement>('.ghost__ticks', ghost));

  // The seal shows the closing sentence; the paragraph stays in the page for screen readers.
  find('.s3__end', el).classList.add('vh');

  const { track, timeline } = scrubbed(ctx, 's3', el, {
    pin: true,
    end: () => `+=${ctx.scrollLength(250)}`,
  });

  gsap.set([ghost, list], { opacity: 0 });
  timeline.fromTo([ghost, list], { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.4);

  // One part after another goes, and a line is drawn through its name as it does.
  const step = 0.35 / words.length;
  const duration = step * 0.8;
  const startOf = (i: number) => 0.5 + i * step;
  words.forEach((word, i) => {
    timeline.fromTo(
      word,
      { '--k': 0 },
      { '--k': 1, duration, ease: 'power2.inOut', immediateRender: false },
      startOf(i),
    );
  });
  const shrink = (target: Element, i: number, to: gsap.TweenVars) =>
    timeline.fromTo(
      target,
      { scale: 1, opacity: 1 },
      { ...to, duration, ease: 'power2.in', immediateRender: false },
      startOf(i),
    );
  letters.forEach((letter, i) => {
    shrink(letter, i, { scale: 0.4, opacity: 0 });
  });
  timeline.fromTo(
    ticks,
    { opacity: 1 },
    { opacity: 0, duration: 0.004, stagger: duration / TICKS, immediateRender: false },
    startOf(4),
  );
  shrink(needle, 5, { scale: 0, opacity: 1 });

  return {
    ...track,
    // By a third of the way in, the grey dial lies under the interface.
    theme: (p) => (p < 0.33 ? 'dark' : 'grey'),
    landing: () => track.trigger.start,
    showsStage: () => true,
    pose: (p, out) => emptyPose(ctx, p, out),
    update(p) {
      seal.written = span(p, 0.84, 0.98);
      if (p >= 1) return; // from here on the seal is S4's
      seal.draw(ctx.calm ? 0 : -32 * (1 - ease.cubicOut(seal.written)), 1);
    },
  };
}

/** Sixty degree marks around the ghost dial, clockwise from twelve; every fifth is longer. */
function drawTicks(group: SVGElement) {
  return Array.from({ length: TICKS }, (_, i) => {
    const angle = (i / TICKS) * Math.PI * 2;
    const inner = i % 5 === 0 ? 40 : 41;
    const line = document.createElementNS(SVG, 'line');
    const point = (n: 1 | 2, r: number) => {
      line.setAttribute(`x${n}`, (Math.sin(angle) * r).toFixed(3));
      line.setAttribute(`y${n}`, (-Math.cos(angle) * r).toFixed(3));
    };
    point(1, inner);
    point(2, 43.5);
    group.append(line);
    return line;
  });
}
