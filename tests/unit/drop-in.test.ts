import { expect, it } from 'vitest';
import { CATCH_AT, DROP_SECONDS, dropIn } from '../../src/scenes/drop-in';

const HEIGHT = 120;

it('starts above the frame and ends exactly at rest', () => {
  expect(dropIn(0, HEIGHT).drop).toBe(HEIGHT);
  expect(dropIn(DROP_SECONDS, HEIGHT)).toEqual({ drop: 0, swing: 0, twist: 0 });
});

it('has no jump, at the catch or at the end', () => {
  for (const t of [CATCH_AT, DROP_SECONDS]) {
    const before = dropIn(t - 0.001, HEIGHT);
    const after = dropIn(t + 0.001, HEIGHT);
    expect(Math.abs(before.drop - after.drop)).toBeLessThan(1);
    expect(Math.abs(before.swing - after.swing)).toBeLessThan(0.002);
    expect(Math.abs(before.twist - after.twist)).toBeLessThan(0.002);
  }
});

it('stretches the chain only a little when it catches', () => {
  for (let t = CATCH_AT; t < DROP_SECONDS; t += 0.01) {
    expect(Math.abs(dropIn(t, HEIGHT).drop)).toBeLessThan(5);
  }
});
