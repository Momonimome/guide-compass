import gsap from 'gsap';
import { split } from '../ui/split';
import { s7, s8, ease } from './poses';
import { scrubbed } from './make';
import { sizeState } from './s7-finishes';
import { lerpPose, type Pose } from '../gl/stage';
import type { Ctx, Scene } from './types';
import { initForm } from '../ui/form';
import { Orbit } from '../ui/orbit';

/**
 * S8 · Reserve (100vh + footer). Within 120px of the enamel dot the cursor is pulled
 * toward it; within 30px it locks on at exactly the dot's on-screen size. The dome
 * flashes, a bone ring crosses the dial, and YOU ARE HERE. rises in.
 * The form works at all times, aligned or not.
 */
export function setupReserve(ctx: Ctx): Scene {
  const el = document.querySelector<HTMLElement>('.s8')!;
  const stage = ctx.stage;
  const before = split(el.querySelector<HTMLElement>('.s8__before')!);
  const title = el.querySelector<HTMLElement>('.s8__title')!;
  const after = split(title);
  const ring = el.querySelector<SVGSVGElement>('.s8__ring')!;
  // The line before alignment hangs under the Compass on a curve, as the hero's does at the
  // start. The paragraph stays in the page (visually hidden) for screen readers.
  const orbit = new Orbit({
    bottom: [{ text: 'You are already ' }, { text: 'guide', italic: true }, { text: 'd.' }],
    size: [14, 28],
    gap: ctx.phone ? 14 : 18,
    // A gentle curve under the case, not a wrap up its sides (phones have a small case).
    span: 0.6,
  });
  el.querySelector<HTMLElement>('.s8__before')!.classList.add('vh');
  const shown = { k: 1 };
  gsap.set(after, { yPercent: 110 });
  gsap.set(title, { visibility: 'visible' });

  const { tl, st } = scrubbed(el, { start: 'top bottom', end: () => 'top top' });

  let aligned = false;
  let atEnd = false;
  let swap: gsap.core.Timeline | null = null;
  const align = (on: boolean) => {
    if (on === aligned) return;
    aligned = on;
    swap?.kill();
    swap = gsap.timeline();
    if (on) {
      stage.flash();
      const c = stage.caseScreen();
      const top = el.getBoundingClientRect().top;
      const dialR = 17.5 * sizeState.scale * stage.pxPerMm();
      const d = stage.dotScreen();
      // The ring grows out of the dot (wherever it has leaned) and settles on the dial's centre.
      gsap.set(ring, { x: d.x, y: d.y - top, opacity: 0.9, scale: (d.r * 2) / 100 });
      gsap.to(ring, { x: c.x, y: c.y - top, scale: (dialR * 2) / 100, opacity: 0, duration: 0.9, ease: 'power2.out' });
      swap.to(shown, { k: 0, duration: 0.45, ease: 'power2.in' }, 0)
        .to(before, { yPercent: 110, duration: 0.35, ease: 'power2.in', stagger: 0.01 }, 0)
        .to(after, { yPercent: 0, duration: 1.0, ease: 'expo.out', stagger: 0.03 }, 0.2);
    } else {
      swap.to(after, { yPercent: 110, duration: 0.35, ease: 'power2.in', stagger: 0.01 }, 0)
        .to(before, { yPercent: 0, duration: 1.0, ease: 'expo.out', stagger: 0.03 }, 0.2)
        .to(shown, { k: 1, duration: 1.0, ease: 'power2.out' }, 0.2);
    }
  };

  // Touch: tapping the Compass plays the same sequence.
  window.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse' || !stage.isEnabled || st.progress < 0.95 || !lidOpen()) return;
    const c = stage.caseScreen();
    if (Math.hypot(e.clientX - c.x, e.clientY - c.y) < c.r * 1.05) align(true);
  }, { passive: true });

  initForm(el);

  // Alignment only while the lid is fully open: it starts to close once S8 passes the top.
  const lidOpen = () => el.getBoundingClientRect().top > -0.02 * ctx.vh;

  return {
    id: 's8',
    el,
    st,
    progress: () => tl.progress(),
    pose(p: number, out: Pose) {
      lerpPose(s7(ctx), s8(ctx), ease.p2io(p), out);
      out.scale = sizeState.scale;
      // Once S8 is at the top, the Compass scrolls up with the page as the footer enters,
      // and the lid swings shut. The dot keeps leaning toward the visitor until it is covered.
      const top = el.getBoundingClientRect().top;
      if (top < 0) {
        out.sy += top / ctx.vh;
        // Shut within the first third of a screen, while the Compass is still in view.
        const k = Math.min(1, Math.max(0, (-top - 0.02 * ctx.vh) / (0.3 * ctx.vh)));
        out.lid = 150 * (1 - ease.p2io(k));
      }
    },
    canvas: () => true,
    theme: () => 'dark',
    start: () => st.end,
    update(p) {
      const k = Math.min(1, Math.max(0, (p - 0.55) / 0.4)) * shown.k;
      if (k <= 0 || !stage.isEnabled) orbit.hide();
      else {
        const c = stage.caseScreen();
        orbit.set(c.x, c.y, c.r, stage.tilt, k, 1);
      }
      const cur = ctx.cursor;
      const top = el.getBoundingClientRect().top;
      // Past S8 the footer's full-width GUIDE takes the bottom of the screen: the fixed
      // bottom row steps aside (the footer has its own links) and returns on the way back up.
      const end = top < -0.15 * ctx.vh;
      if (end !== atEnd) { atEnd = end; document.documentElement.classList.toggle('is-end', end); }
      const open = top > -0.02 * ctx.vh;
      // Release (touch included): scrolled back up into S7, or the lid has started to close.
      if (!cur.fine && aligned && (p < 0.9 || !open)) align(false);
      if (!cur.fine || !cur.free) return;
      const active = p > 0.97 && open && stage.isEnabled;
      if (!active) {
        cur.pull = null;
        cur.size = null;
        if (aligned && (p < 0.9 || !open)) align(false);
        return;
      }
      const d = stage.dotScreen();
      const dist = Math.hypot(cur.pointer.x - d.x, cur.pointer.y - d.y);
      if (aligned) {
        if (dist > 160) {
          cur.pull = null;
          cur.size = null;
          align(false);
        } else {
          cur.pull = { x: d.x, y: d.y, k: 1 };
          cur.size = d.r * 2;
        }
        return;
      }
      if (dist < 30) {
        cur.pull = { x: d.x, y: d.y, k: 1 };
        cur.size = d.r * 2;
        align(true);
      } else if (dist < 120) {
        cur.pull = { x: d.x, y: d.y, k: 0.55 * (1 - (dist - 30) / 90) };
        cur.size = null;
      } else {
        cur.pull = null;
        cur.size = null;
      }
    },
  };
}

