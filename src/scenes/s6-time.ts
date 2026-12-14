import gsap from 'gsap';
import { s6 } from './poses';
import { scrubbed } from './make';
import type { Ctx, Scene } from './types';
import type { Pose } from '../gl/stage';

/**
 * S6 · Time (pinned 200vh). A black circle grows from the pointer over the bone field,
 * then a side tracking shot along the chain. TIME is fitted to the viewport width:
 * T and M are on the back layer (behind the chain), I and E on the front layer.
 */
export function setupTime(ctx: Ctx): Scene {
  const el = document.querySelector<HTMLElement>('.s6')!;
  const field = el.querySelector<HTMLElement>('.s6__field')!;
  const front = document.querySelector<HTMLElement>('.front')!;
  const frontTime = front.querySelector<HTMLElement>('.front__time')!;
  const copy = el.querySelector<HTMLElement>('.s6__copy')!;
  // The copy sits over the letters, so it lives on its own fixed layer above the
  // front text and inverts against whatever is beneath it (bone on black, black on bone).
  // A visually hidden copy stays in place, so screen readers meet it in reading order
  // (the fixed layer ends up after the footer).
  const sr = copy.cloneNode(true) as HTMLElement;
  sr.classList.add('vh');
  copy.before(sr);
  const copyLayer = document.createElement('div');
  copyLayer.className = 'front-copy';
  copyLayer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(copyLayer);
  copyLayer.appendChild(copy);

  const { tl, st } = scrubbed(el, { pin: true, end: () => `+=${ctx.len(200)}` });
  tl.fromTo(copy, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.1, ease: 'expo.out' }, 0.14);

  let origin: { x: number; y: number } | null = null;
  let lastR = -1;
  return {
    id: 's6',
    el,
    st,
    progress: () => tl.progress(),
    pose: (p: number, out: Pose) => void s6(ctx, p, out),
    canvas: (p) => p >= 0.12,
    theme: (p) => (p < 0.12 ? 'light' : 'dark'),
    // Menu and pager land once the black has filled and the copy has faded in, not on bone.
    start: () => st.start + 0.25 * (st.end - st.start),
    update(p) {
      // Transition in: the black circle grows from the pointer during the first 12%.
      const k = gsap.parseEase('power3.inOut')(Math.min(1, p / 0.12));
      if (p <= 0) origin = null;
      else if (!origin) origin = ctx.cursor.fine ? { ...ctx.cursor.pos } : { x: ctx.vw / 2, y: ctx.vh / 2 };
      const o = origin ?? { x: ctx.vw / 2, y: ctx.vh / 2 };
      const far = Math.max(Math.hypot(o.x, o.y), Math.hypot(ctx.vw - o.x, o.y), Math.hypot(o.x, ctx.vh - o.y), Math.hypot(ctx.vw - o.x, ctx.vh - o.y));
      const r = far * k;
      if (Math.abs(r - lastR) > 0.05) {
        lastR = r;
        field.style.clipPath = `circle(${r.toFixed(1)}px at ${o.x.toFixed(1)}px ${o.y.toFixed(1)}px)`;
      }
      el.classList.toggle('is-dark', p >= 0.12);

      // The front layer follows S6 while it is on screen.
      const top = el.getBoundingClientRect().top;
      const visible = p >= 0.12 && top < ctx.vh && top > -ctx.vh;
      front.style.visibility = copyLayer.style.visibility = visible ? 'visible' : 'hidden';
      if (visible) frontTime.style.transform = copyLayer.style.transform = `translate3d(0, ${top.toFixed(2)}px, 0)`;
    },
  };
}

/** Full-width word rule (REF-B): TIME spans the viewport width minus both margins. */
export function fitWords() {
  const vw = document.documentElement.clientWidth;
  const m = Math.min(40, Math.max(16, 0.022 * window.innerWidth)); // --m
  const target = vw - 2 * m;
  document.querySelectorAll<HTMLElement>('.fitword').forEach((w) => {
    w.style.fontSize = '100px';
    const letters = Array.from(w.querySelectorAll<HTMLElement>('.l'));
    const width = letters.reduce((s, l) => s + l.getBoundingClientRect().width, 0) || w.scrollWidth;
    w.style.fontSize = `${((100 * target) / width).toFixed(2)}px`;
  });
}
