import gsap from 'gsap';
import { s3, s3DotPx, seg, ease } from './poses';
import { scrubbed } from './make';
import { Orbit } from '../ui/orbit';
import type { Ctx, Scene } from './types';
import type { Pose } from '../gl/stage';

/**
 * S3 · Empty (pinned 250vh). A push in to macro until the dial is a field of brushed grey.
 * The parts of an ordinary compass fade on as a 22% overlay, then are removed one at a time.
 * They are the only compass markings on the whole site and never part of the 3D model.
 */
export function setupEmpty(ctx: Ctx): Scene {
  const el = document.querySelector<HTMLElement>('.s3')!;
  const ghost = el.querySelector<SVGSVGElement>('.ghost')!;
  const ticksG = ghost.querySelector<SVGGElement>('.ghost__ticks')!;
  const NS = 'http://www.w3.org/2000/svg';
  const ticks: SVGLineElement[] = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2; // clockwise from 12 o'clock
    const l = document.createElementNS(NS, 'line');
    const r0 = i % 5 === 0 ? 40 : 41;
    l.setAttribute('x1', (Math.sin(a) * r0).toFixed(3));
    l.setAttribute('y1', (-Math.cos(a) * r0).toFixed(3));
    l.setAttribute('x2', (Math.sin(a) * 43.5).toFixed(3));
    l.setAttribute('y2', (-Math.cos(a) * 43.5).toFixed(3));
    ticksG.appendChild(l);
    ticks.push(l);
  }
  const letter = (c: string) => ghost.querySelector<SVGTextElement>(`.ghost__${c}`)!;
  const needle = ghost.querySelector<SVGPathElement>('.ghost__needle')!;
  const strike = Array.from(el.querySelectorAll<HTMLElement>('.strike span'));
  const list = el.querySelector<HTMLElement>('.strike')!;
  // The closing sentence is set as a seal around the dot: the first half over it, the
  // second under it. The paragraph stays in the page for screen readers.
  el.querySelector<HTMLElement>('.s3__end')!.classList.add('vh');
  seal = new Orbit({
    top: [{ text: 'We took everything off the dial.' }],
    bottom: [{ text: 'What’s left is you.', italic: true }],
    size: [14, 30],
    gap: ctx.phone ? 12 : 16,
  });
  gsap.set(list, { opacity: 0 }); // opacity only: the list stays readable to screen readers

  let dotR = 0;
  const { tl, st } = scrubbed(el, { pin: true, end: () => `+=${ctx.len(250)}` });
  // 40%..50%: the ghost marks and the list come on.
  tl.fromTo(ghost, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.4);
  tl.fromTo(list, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.4);
  // 50%..85%: removed one at a time. A line draws through each word as its mark goes.
  const step = 0.35 / 6;
  const remove = (target: Element | Element[], i: number, word: HTMLElement, opts: gsap.TweenVars = { scale: 0.4, opacity: 0 }) => {
    const at = 0.5 + i * step;
    tl.fromTo(target, { scale: 1, opacity: 1 }, { ...opts, duration: step * 0.8, ease: 'power2.in', immediateRender: false }, at);
    tl.fromTo(word, { '--k': 0 }, { '--k': 1, duration: step * 0.8, ease: 'power2.inOut', immediateRender: false }, at);
  };
  remove(letter('w'), 0, strike[0]);
  remove(letter('e'), 1, strike[1]);
  remove(letter('s'), 2, strike[2]);
  remove(letter('n'), 3, strike[3]);
  tl.fromTo(ticks, { opacity: 1 }, { opacity: 0, duration: 0.004, stagger: (step * 0.8) / 60, immediateRender: false }, 0.5 + 4 * step);
  tl.fromTo(strike[4], { '--k': 0 }, { '--k': 1, duration: step * 0.8, ease: 'power2.inOut', immediateRender: false }, 0.5 + 4 * step);
  remove(needle, 5, strike[5], { scale: 0, opacity: 1 });
  // End (84%..98%): the seal writes itself around the dot while turning into place.

  return {
    id: 's3',
    el,
    st,
    progress: () => tl.progress(),
    pose: (p: number, out: Pose) => {
      const r = Math.round(s3DotPx(ctx) / 2);
      if (r !== dotR) el.style.setProperty('--dotr', `${(dotR = r)}px`);
      s3(ctx, p, out);
    },
    canvas: () => true,
    // By a third of the push the brushed dial is under the interface rows.
    theme: (p) => (p < 0.33 ? 'dark' : 'grey'),
    start: () => st.start,
    update(p) {
      sealK = seg(p, 0.84, 0.98);
      // Once S3 is done, S4 owns the seal.
      if (p >= 1) return;
      if (sealK <= 0 || !ctx.stage.isEnabled) { seal.hide(); return; }
      const d = ctx.stage.dotScreen();
      seal.set(d.x, d.y, d.r, ctx.calm ? 0 : -32 * (1 - ease.p2o(sealK)), sealK, 1);
    },
  };
}

/** The seal around the dot; S4 carries it on into the push and lets it go. */
export let seal: Orbit;
/** How much of the seal S3 has written (0..1). */
export let sealK = 0;
