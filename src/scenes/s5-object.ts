import gsap from 'gsap';
import { scrubbed } from './make';
import type { Ctx, Scene } from './types';

/** Refits the card scale after a resize (set by setupObject). */
let refitObject = () => {};

/**
 * S5 · The object (pinned 300vh, REF-C). Bone field, the 3D canvas off.
 * A horizontal truck: the card row travels right to left, linear with scroll. It can
 * also be dragged (with inertia), which simply scrolls the page. On phones: a native
 * horizontal scroller with centre snap, not pinned.
 */
export function setupObject(ctx: Ctx): Scene {
  const el = document.querySelector<HTMLElement>('.s5')!;
  const clumps = Array.from(el.querySelectorAll<HTMLElement>('.clump'));
  const row = el.querySelector<HTMLElement>('.row')!;
  const track = el.querySelector<HTMLElement>('.row__track')!;
  const cards = Array.from(track.querySelectorAll<HTMLElement>('.card'));
  const imgCards = cards.filter((c) => c.classList.contains('card--img'));
  const counter = el.querySelector<HTMLElement>('.s5__n')!;
  const pinned = !ctx.phone;

  // Card scale: 1 at 1440 wide, scaled with the viewport width below 1280, and capped so
  // the tallest card and its caption fit between the sentence and the counter.
  const setK = () => {
    if (!pinned) return;
    const byW = ctx.vw >= 1280 ? 1 : ctx.vw / 1280;
    const byH = (ctx.vh * 0.5 - 96) / 440;
    el.style.setProperty('--k', Math.max(0.45, Math.min(1, byW, byH)).toFixed(3));
  };
  setK();
  refitObject = setK;

  const { tl, st } = scrubbed(el, { pin: pinned, start: pinned ? 'top top' : 'top bottom', end: () => (pinned ? `+=${ctx.len(300)}` : 'bottom top') });

  // Headline letters drift apart into three clumps (0.35em gaps), and close again at the end.
  tl.fromTo(clumps[0], { x: 0 }, { x: '-0.35em', duration: 0.2, ease: 'power2.out' }, 0)
    .fromTo(clumps[2], { x: 0 }, { x: '0.35em', duration: 0.2, ease: 'power2.out' }, 0)
    .to(clumps[0], { x: 0, duration: 0.15, ease: 'power2.inOut' }, 0.85)
    .to(clumps[2], { x: 0, duration: 0.15, ease: 'power2.inOut' }, 0.85);

  // Truck: left edge of card 1 at x 55% to right edge of card 9 at x 45%.
  const startX = () => ctx.vw * 0.55;
  const endX = () => ctx.vw * 0.45 - track.scrollWidth;
  if (pinned) {
    tl.fromTo(track, { x: startX }, { x: endX, duration: 0.84, ease: 'none' }, 0.08);
    // Keyboard: tabbing to a control on a card that is off screen scrolls the truck until
    // that card is centred (after the browser's own focus scroll, hence the frame's wait).
    track.addEventListener('focusin', (e) => {
      const t = e.target as Element;
      // Keyboard focus only: a mouse press focuses links too, and moving the row then would
      // pull the pill out from under the pointer before the click lands.
      if (!t.matches(':focus-visible')) return;
      const card = t.closest<HTMLElement>('.card');
      if (!card) return;
      requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        const want = (gsap.getProperty(track, 'x') as number) + ctx.vw / 2 - (r.left + r.width / 2);
        const t = Math.min(1, Math.max(0, (want - startX()) / (endX() - startX())));
        const y = st.start + (0.08 + 0.84 * t) * (st.end - st.start);
        if (ctx.lenis) ctx.lenis.scrollTo(y, { immediate: true });
        else window.scrollTo({ top: y, behavior: 'instant' });
      });
    });
  }

  // Drag (pointer devices): dragging the row scrolls the page; release carries inertia
  // (calm mode, without Lenis: native scrolling, and the release does not glide).
  if (pinned && ctx.cursor.fine) {
    const lenis = ctx.lenis;
    const scrollY = () => (lenis ? lenis.scroll : window.scrollY);
    let down = false, x0 = 0, s0 = 0, lastX = 0, lastT = 0, v = 0;
    const ratio = () => (st.end - st.start) * 0.84 / Math.max(1, track.scrollWidth + ctx.vw * 0.1);
    row.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || (e.target as Element).closest('a, button')) return;
      down = true;
      x0 = lastX = e.clientX;
      lastT = performance.now();
      s0 = scrollY();
      v = 0;
      row.setPointerCapture(e.pointerId);
    });
    row.addEventListener('pointermove', (e) => {
      if (!down) return;
      const now = performance.now();
      const dt = Math.max(1, now - lastT);
      v = 0.8 * v + 0.2 * ((e.clientX - lastX) / dt);
      lastX = e.clientX;
      lastT = now;
      const y = s0 - (e.clientX - x0) * ratio();
      if (lenis) lenis.scrollTo(y, { immediate: true });
      else window.scrollTo({ top: y, behavior: 'instant' });
    });
    const up = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      if (row.hasPointerCapture(e.pointerId)) row.releasePointerCapture(e.pointerId);
      if (!lenis) return;
      const target = Math.min(st.end, Math.max(st.start, lenis.scroll - v * 380 * ratio()));
      lenis.scrollTo(target, { duration: 0.9, easing: (t) => 1 - Math.pow(1 - t, 3) });
    };
    row.addEventListener('pointerup', up);
    row.addEventListener('pointercancel', up);
  }

  let lastN = -1;
  return {
    id: 's5',
    el,
    st,
    progress: () => tl.progress(),
    canvas: () => false,
    theme: () => 'light',
    // Where the pager and menu land: S5's top at the top of the screen (on phones the
    // trigger starts a screen earlier, with S5 still below the fold).
    start: () => (pinned ? st.start : st.end - el.offsetHeight),
    update() {
      // Odd and even cards drift 1.5% apart vertically as they cross; the counter names
      // the image card nearest the centre.
      const mid = ctx.vw / 2;
      let best = 0, bestD = Infinity;
      cards.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        if (pinned) {
          const k = Math.max(-1, Math.min(1, (cx - mid) / mid));
          c.style.translate = `0 ${((i % 2 ? -1 : 1) * 0.0075 * ctx.vh * k).toFixed(2)}px`;
        }
        const j = imgCards.indexOf(c);
        if (j >= 0 && Math.abs(cx - mid) < bestD) { bestD = Math.abs(cx - mid); best = j; }
      });
      if (best !== lastN) { lastN = best; counter.textContent = String(best + 1); }
    },
  };
}

export function resizeObject() {
  refitObject();
  gsap.set('.s5 .card', { clearProps: 'translate' });
}
