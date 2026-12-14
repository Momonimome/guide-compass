import gsap from 'gsap';
import { s6End, s7, ease } from './poses';
import { scrubbed } from './make';
import { lerpPose, type Pose, type FinishId } from '../gl/stage';
import type { Ctx, Scene } from './types';

/**
 * S7 · Finishes (100vh, not pinned). The Compass arrives from its S6 pose with the lid
 * opening, scrubbed over this scene's entrance. Finish change: a spin through edge-on,
 * materials swap at that frame. FLIP shows the back. The size toggle scales 1 <-> 0.875.
 */
export function setupFinishes(ctx: Ctx): Scene {
  const el = document.querySelector<HTMLElement>('.s7')!;
  const stage = ctx.stage;
  const pills = Array.from(el.querySelectorAll<HTMLButtonElement>('.s7__pills .pill'));
  const lines = Array.from(el.querySelectorAll<HTMLElement>('.s7__lines [data-finish]'));
  const sizes = Array.from(el.querySelectorAll<HTMLButtonElement>('.toggle__opt'));
  const flip = el.querySelector<HTMLButtonElement>('.s7__flip')!;
  const flipFront = flip.querySelector<HTMLElement>('.s7__flip-front')!;
  const flipBack = flip.querySelector<HTMLElement>('.s7__flip-back')!;
  const ruler = el.querySelector<HTMLElement>('.ruler')!;
  const rulerV = el.querySelector<HTMLElement>('.ruler__v')!;
  const controls = Array.from(el.querySelectorAll<HTMLElement>('.s7__finishes, .s7__controls'));
  let controlsK = -1;

  const { tl, st } = scrubbed(el, { start: 'top bottom', end: () => 'top top' });
  const state = sizeState;
  let busy = false;
  let finish: FinishId = 'black';
  let back = false;

  pills.forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.finish as FinishId;
    if (busy || id === finish) return;
    busy = true;
    finish = id;
    pills.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    lines.forEach((l) => (l.hidden = l.dataset.finish !== id));
    // Turn 90 degrees to edge-on, swap at that frame, turn back. 0.9s, input ignored meanwhile.
    gsap.timeline({ onComplete: () => { busy = false; } })
      .to(stage.extra, { spin: Math.PI / 2, duration: 0.45, ease: 'power3.in' })
      .add(() => stage.setFinish(id))
      .to(stage.extra, { spin: 0, duration: 0.45, ease: 'power3.out' });
  }));

  flip.addEventListener('click', () => {
    if (busy) return;
    busy = true;
    back = !back;
    flip.classList.toggle('is-on', back);
    flipFront.hidden = back;
    flipBack.hidden = !back;
    gsap.to(stage.extra, { flip: back ? Math.PI : 0, duration: 1.1, ease: 'power3.inOut', onComplete: () => { busy = false; } });
  });

  sizes.forEach((b) => b.addEventListener('click', () => {
    const mm = Number(b.dataset.size);
    if (busy || mm === state.mm) return;
    sizes.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    gsap.to(state, { scale: mm === 35 ? 0.875 : 1, mm, duration: 0.6, ease: 'power3.inOut', onUpdate: () => { rulerV.textContent = String(Math.round(state.mm)); } });
  }));

  return {
    id: 's7',
    el,
    st,
    progress: () => tl.progress(),
    pose(p: number, out: Pose) {
      const from = s6End(ctx), to = s7(ctx);
      lerpPose(from, to, ease.p2io(p), out);
      out.lid = 150 * ease.p3o(Math.max(0, (p - 0.25) / 0.75));
      out.scale = state.scale;
    },
    canvas: () => true,
    theme: () => 'dark',
    start: () => st.end,
    update() {
      const top = el.getBoundingClientRect().top;
      const near = Math.abs(top) < ctx.vh * 0.3;
      ruler.style.opacity = near ? String(Math.max(0, 1 - Math.abs(top) / (ctx.vh * 0.3)).toFixed(3)) : '0';
      // Leaving for S8: the pills and toggle fade before they can cross the dial (phones especially).
      const k = top >= 0 ? 1 : Math.max(0, 1 + top / (ctx.vh * 0.3));
      if (Math.abs(k - controlsK) > 0.005) {
        controlsK = k;
        controls.forEach((c) => {
          c.style.opacity = k.toFixed(3);
          c.style.visibility = k === 0 ? 'hidden' : '';
        });
      }
      if (stage.isEnabled && near) {
        const c = stage.caseScreen();
        const h = c.r * 2;
        if (ctx.phone) ruler.style.left = `${Math.min(ctx.vw - 60, c.x + c.r + 18).toFixed(1)}px`;
        else ruler.style.left = '';
        ruler.style.height = `${h.toFixed(1)}px`;
        ruler.style.transform = `translate3d(0, ${(c.y - c.r - top).toFixed(1)}px, 0)`;
      }
    },
  };
}

/** The chosen size, shared with S8. */
export const sizeState = { scale: 1, mm: 40 };
