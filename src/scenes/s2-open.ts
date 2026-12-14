import { split } from '../ui/split';
import { s2 } from './poses';
import { scrubbed, riseIn, dropOut } from './make';
import type { Ctx, Scene } from './types';
import type { Pose } from '../gl/stage';
import gsap from 'gsap';

/** S2 · Open (pinned 200vh). Arc and dolly in; the lid swings open; LOOK WITHIN reads. */
export function setupOpen(ctx: Ctx): Scene {
  const el = document.querySelector<HTMLElement>('.s2')!;
  const a = split(el.querySelector<HTMLElement>('.s2__a')!);
  const b = split(el.querySelector<HTMLElement>('.s2__b')!);
  gsap.set([...a, ...b], { yPercent: 110 });

  const { tl, st } = scrubbed(el, { pin: true, end: () => `+=${ctx.len(200)}` });
  riseIn(tl, a, 0.1);
  dropOut(tl, a, 0.55);
  riseIn(tl, b, 0.59);

  return {
    id: 's2',
    el,
    st,
    progress: () => tl.progress(),
    pose: (p: number, out: Pose) => void s2(ctx, p, out),
    canvas: () => true,
    theme: () => 'dark',
    start: () => st.start,
  };
}
