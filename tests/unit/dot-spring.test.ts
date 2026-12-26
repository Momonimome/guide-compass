import { describe, expect, it } from 'vitest';
import { DIAL_RADIUS, DOT_RADIUS } from '../../src/gl/dimensions';
import { DotSpring } from '../../src/gl/dot-spring';

/** Runs the spring for `seconds` at `fps`, and calls `each` after every step. */
function run(
  spring: DotSpring,
  pointer: { x: number; y: number } | null,
  { fps = 60, seconds = 3, each = () => {} }: { fps?: number; seconds?: number; each?: () => void },
) {
  let moving = true;
  for (let i = 1; i <= fps * seconds; i++) {
    moving = spring.step((i * 1000) / fps, pointer);
    each();
  }
  return moving;
}

describe('the enamel dot', () => {
  it('leans toward the pointer and comes to rest', () => {
    const spring = new DotSpring(false);
    expect(run(spring, { x: 40, y: 0 }, {})).toBe(false);
    expect(spring.x).toBeGreaterThan(10);
    expect(spring.y).toBeCloseTo(0);
  });

  it('goes back to the centre without a pointer', () => {
    const spring = new DotSpring(false);
    run(spring, { x: 9, y: 9 }, {});
    spring.idle(0);
    run(spring, null, {});
    expect(Math.hypot(spring.x, spring.y)).toBeCloseTo(0);
  });

  it('never leaves the dial, however far and fast the pointer moves', () => {
    const spring = new DotSpring(false);
    const rim = DIAL_RADIUS - DOT_RADIUS;
    const pointer = { x: 5000, y: -5000 };
    let steps = 0;
    run(spring, pointer, {
      each: () => {
        if (++steps % 12 === 0) pointer.x *= -1;
        expect(Math.hypot(spring.x, spring.y)).toBeLessThan(rim);
      },
    });
  });

  it('comes to rest at the same place at 30 and at 144 frames a second', () => {
    const slow = new DotSpring(false);
    const fast = new DotSpring(false);
    run(slow, { x: 6, y: 3 }, { fps: 30 });
    run(fast, { x: 6, y: 3 }, { fps: 144 });
    expect(slow.x).toBeCloseTo(fast.x, 3);
    expect(slow.y).toBeCloseTo(fast.y, 3);
  });

  it('does not bounce in calm mode', () => {
    const settled = new DotSpring(true);
    run(settled, { x: 40, y: 0 }, { seconds: 6 });
    const spring = new DotSpring(true);
    run(
      spring,
      { x: 40, y: 0 },
      {
        each: () => expect(spring.x).toBeLessThanOrEqual(settled.x + 0.01),
      },
    );
  });
});
