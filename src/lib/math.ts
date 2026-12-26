/** Small numeric helpers shared by the scenes and the 3D code. No dependencies, no state. */

/** Degrees to radians: `90 * DEG`. */
export const DEG = Math.PI / 180;

export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
export const clamp01 = (x: number) => clamp(x, 0, 1);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Interpolates in log space, so a camera dolly feels even from metres to millimetres. */
export const lerpLog = (a: number, b: number, t: number) =>
  Math.exp(lerp(Math.log(a), Math.log(b), t));

/** How far `x` is through the span `a..b`, clamped to 0..1. */
export const span = (x: number, a: number, b: number) => clamp01((x - a) / (b - a));

export const smoothstep = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/** Easing curves for values computed per frame. GSAP's own eases are used inside timelines. */
export const ease = {
  quadInOut: (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2),
  cubicIn: (t: number) => t ** 3,
  cubicOut: (t: number) => 1 - (1 - t) ** 3,
  cubicInOut: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2),
  quartOut: (t: number) => 1 - (1 - t) ** 4,
  quartInOut: (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2),
};

/**
 * Monotone cubic interpolation (Fritsch–Carlson) through the knots `(xs[i], ys[i])`, flat at
 * the first knot. Unlike a plain spline it never overshoots, so a camera that should only
 * move forward never drifts back between two knots.
 */
export function monotoneCubic(xs: readonly number[], ys: readonly number[], x: number): number {
  const last = xs.length - 1;
  const slopes = xs.slice(0, last).map((_, i) => (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  const tangents = xs.map((_, i) => {
    if (i === 0) return 0;
    if (i === last) return slopes[last - 1];
    const before = slopes[i - 1];
    const after = slopes[i];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });

  let i = 0;
  while (i < last - 1 && x > xs[i + 1]) i++;
  const width = xs[i + 1] - xs[i];
  const t = clamp01((x - xs[i]) / width);
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * ys[i] +
    (t3 - 2 * t2 + t) * width * tangents[i] +
    (3 * t2 - 2 * t3) * ys[i + 1] +
    (t3 - t2) * width * tangents[i + 1]
  );
}
