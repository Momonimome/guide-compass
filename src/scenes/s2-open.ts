import gsap from 'gsap';
import { find } from '../lib/dom';
import { split } from '../ui/split';
import { openPose } from './poses';
import { dropOut, riseIn, scrubbed } from './scrub';
import type { Scene, SceneContext } from './types';

/** S2 · Open. The camera closes in, the lid swings open, and light finds the words inside it. */
export function openScene(ctx: SceneContext): Scene {
  const el = find('.s2');
  const first = split(find('.s2__a', el));
  const second = split(find('.s2__b', el));
  gsap.set([...first, ...second], { yPercent: 110 });

  const { track, timeline } = scrubbed(ctx, 's2', el, {
    pin: true,
    end: () => `+=${ctx.scrollLength(200)}`,
  });
  riseIn(timeline, first, 0.04);
  dropOut(timeline, first, 0.52);
  riseIn(timeline, second, 0.57);

  return {
    ...track,
    theme: () => 'dark',
    landing: () => track.trigger.start,
    showsStage: () => true,
    pose: (p, out) => openPose(ctx, p, out),
  };
}
