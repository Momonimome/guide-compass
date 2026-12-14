import gsap from 'gsap';
import { split } from '../ui/split';
import { s3, s4, seg, ease } from './poses';
import { seal, sealK } from './s3-empty';
import { scrubbed, riseIn, dropOut } from './make';
import type { Ctx, Scene } from './types';
import { basePose, type Pose } from '../gl/stage';

/**
 * S4 · The dot (pinned 200vh). A straight push into the dot until red fills the screen.
 * At 40%, inside the solid red frame, the 3D view is replaced by a flat DOM circle of the
 * same red. From 65% it collapses to the pointer, uncovering the bone field of S5, until it
 * is 14px: the cursor again.
 */
export function setupDot(ctx: Ctx): Scene {
  const el = document.querySelector<HTMLElement>('.s4')!;
  const red = el.querySelector<HTMLElement>('.s4__red')!;
  const title = el.querySelector<HTMLElement>('.s4__title')!;
  const chars = el.querySelectorAll<HTMLElement>('.s4__line');
  title.setAttribute('aria-label', (title.textContent ?? '').replace(/\s+/g, ' ').trim());
  chars.forEach((l) => l.setAttribute('aria-hidden', 'true'));
  const all = Array.from(chars).flatMap((l) => split(l));
  gsap.set(all, { yPercent: 110 });

  const { tl, st } = scrubbed(el, { pin: true, end: () => `+=${ctx.len(200)}` });
  riseIn(tl, all, 0.42);
  dropOut(tl, all, 0.58);

  let lastR = -1, lastX = -1, lastY = -1;
  const calmPose = basePose();
  return {
    id: 's4',
    el,
    st,
    progress: () => tl.progress(),
    pose: (p: number, out: Pose) => {
      s4(ctx, p, out);
      // Calm: no dive into the dot. The camera holds the S3 frame and the red fades up over it.
      if (ctx.calm) out.dist = s3(ctx, 1, calmPose).dist;
    },
    canvas: (p) => p < 0.4,
    theme: (p) => (p < 0.4 ? 'grey' : p < 0.66 ? 'red' : 'light'),
    start: () => st.start,
    update(p) {
      // The seal grows with the dot as the camera dives in, turns, and fades before the red.
      // Calm: no turn, and gone before the red starts to fade up (14%).
      if (p > 0) {
        const o = 1 - (ctx.calm ? seg(p, 0.02, 0.13) : seg(p, 0.08, 0.28));
        if (o <= 0 || sealK <= 0 || !ctx.stage.isEnabled) seal.hide();
        else {
          const d = ctx.stage.dotScreen();
          seal.set(d.x, d.y, d.r, ctx.calm ? 0 : 70 * ease.p2i(seg(p, 0, 0.3)), sealK, o);
        }
      }
      const from = ctx.calm ? 0.14 : 0.4;
      const on = p >= from && p < 0.999;
      if (ctx.calm) red.style.opacity = on ? seg(p, 0.14, 0.38).toFixed(3) : '';
      el.classList.toggle('is-bone', p >= 0.4);
      red.style.visibility = on ? 'visible' : 'hidden';
      // Opacity, not visibility: the heading stays in the accessibility tree.
      title.style.opacity = p >= 0.4 && p < 0.66 ? '1' : '0';
      if (!on) return;
      const full = Math.hypot(ctx.vw, ctx.vh);
      const k = gsap.parseEase('power3.inOut')(Math.min(1, Math.max(0, (p - 0.65) / 0.35)));
      const cx = ctx.cursor.fine ? ctx.cursor.pos.x : ctx.vw / 2;
      const cy = ctx.cursor.fine ? ctx.cursor.pos.y : ctx.vh / 2;
      // From full screen (centred on the dot) to 7px around the pointer.
      const x = ctx.vw / 2 + (cx - ctx.vw / 2) * k;
      const y = ctx.vh / 2 + (cy - ctx.vh / 2) * k;
      const r = full + (7 - full) * k;
      if (Math.abs(r - lastR) < 0.05 && Math.abs(x - lastX) < 0.05 && Math.abs(y - lastY) < 0.05) return;
      lastR = r; lastX = x; lastY = y;
      red.style.clipPath = `circle(${r.toFixed(2)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
    },
  };
}
