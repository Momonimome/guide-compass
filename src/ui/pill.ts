import { lerpK } from './ease';

/**
 * Pill buttons: the fill grows from the point where the pointer entered (0.45s, CSS),
 * and pills pull toward the pointer within 60px, by at most 8px.
 */
export function initPills(magnetic: boolean) {
  const pills = Array.from(document.querySelectorAll<HTMLElement>('.pill'));
  for (const p of pills) {
    const at = (e: PointerEvent) => {
      const r = p.getBoundingClientRect();
      p.style.setProperty('--fx', `${e.clientX - r.left}px`);
      p.style.setProperty('--fy', `${e.clientY - r.top}px`);
    };
    p.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      at(e);
      p.classList.add('is-hot');
    });
    p.addEventListener('pointerleave', (e) => {
      at(e);
      p.classList.remove('is-hot');
    });
  }
  if (!magnetic) return () => {};

  let px = -9999, py = -9999;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX;
    py = e.clientY;
  }, { passive: true });

  const state = new Map<HTMLElement, { x: number; y: number }>();
  /** Per frame. */
  return () => {
    if (px === -9999) return; // no mouse yet
    // All reads first, then all writes: one layout pass per frame, not one per pill.
    const rects = pills.map((p) => p.getBoundingClientRect());
    const f = lerpK(0.2);
    pills.forEach((p, i) => {
      const s = state.get(p) ?? { x: 0, y: 0 };
      const r = rects[i];
      let tx = 0, ty = 0;
      if (r.width && r.bottom > 0 && r.top < window.innerHeight) {
        const cx = r.left - s.x + r.width / 2, cy = r.top - s.y + r.height / 2;
        const nx = Math.max(r.left - s.x, Math.min(px, r.right - s.x));
        const ny = Math.max(r.top - s.y, Math.min(py, r.bottom - s.y));
        const d = Math.hypot(px - nx, py - ny);
        if (d < 60) {
          const k = 1 - d / 60;
          const dx = px - cx, dy = py - cy;
          const len = Math.hypot(dx, dy) || 1;
          const m = Math.min(8, len * 0.25) * k;
          tx = (dx / len) * m;
          ty = (dy / len) * m;
        }
      }
      s.x += (tx - s.x) * f;
      s.y += (ty - s.y) * f;
      if (Math.abs(s.x) < 0.01 && Math.abs(s.y) < 0.01 && tx === 0 && ty === 0) {
        if (state.has(p)) { p.style.translate = ''; state.delete(p); }
        return;
      }
      state.set(p, s);
      p.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`;
    });
  };
}
