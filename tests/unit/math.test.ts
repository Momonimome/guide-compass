import { describe, expect, it } from 'vitest';
import { clamp, ease, lerpLog, monotoneCubic, span } from '../../src/lib/math';

describe('span', () => {
  it('maps a range to 0..1 and holds the ends', () => {
    expect(span(5, 0, 10)).toBe(0.5);
    expect(span(-3, 0, 10)).toBe(0);
    expect(span(30, 0, 10)).toBe(1);
  });

  it('also runs backwards', () => {
    expect(span(8, 10, 0)).toBeCloseTo(0.2);
  });
});

it('clamp keeps a value inside its limits', () => {
  expect([clamp(-1, 0, 2), clamp(1, 0, 2), clamp(9, 0, 2)]).toEqual([0, 1, 2]);
});

it('lerpLog covers equal ratios in equal steps', () => {
  expect(lerpLog(1, 100, 0.5)).toBeCloseTo(10);
});

it.each(Object.entries(ease))('%s runs from 0 to 1 without turning back', (_, curve) => {
  expect(curve(0)).toBeCloseTo(0);
  expect(curve(1)).toBeCloseTo(1);
  for (let t = 0.01; t <= 1; t += 0.01) {
    expect(curve(t)).toBeGreaterThanOrEqual(curve(t - 0.01) - 1e-9);
  }
});

describe('monotoneCubic', () => {
  const xs = [0, 0.3, 0.7, 1];
  const ys = [9, 8, 2, 1.5];

  it('passes through every knot', () => {
    xs.forEach((x, i) => {
      expect(monotoneCubic(xs, ys, x)).toBeCloseTo(ys[i]);
    });
  });

  it('never turns back between knots', () => {
    for (let x = 0.005; x <= 1; x += 0.005) {
      expect(monotoneCubic(xs, ys, x)).toBeLessThanOrEqual(monotoneCubic(xs, ys, x - 0.005) + 1e-9);
    }
  });
});
