import { clamp, lerp } from '../lib/math';
import { PIVOT_Y } from './dimensions';

/**
 * Where the chain runs, without any rendering. Two layouts, blended by one number:
 *   0  hanging: two strands rise from the jump ring in a narrow V;
 *   1  in line: both strands run side by side along +Y, sagging a little. Once the pendant is
 *      rolled 90 degrees this is the horizontal chain of the Time scene.
 */

export type Point = readonly [x: number, y: number, z: number];

/** The first link hooks through the jump ring. */
const START_Y = PIVOT_Y - 0.05;
const LINE_LENGTH = 290;
const LINE_SAG = 2;

const HANGING_RIGHT: readonly Point[] = [
  [0, START_Y, -1.8],
  [0.6, 38.6, -1.8],
  [3.2, 45, -1.9],
  [8.5, 55, -2.0],
  [16, 67, -2.2],
  [26, 84, -2.4],
  [42, 112, -2.6],
  [64, 152, -2.8],
  [92, 205, -3.0],
  [124, 262, -3.2],
  [150, 310, -3.4],
];
const HANGING_LEFT: readonly Point[] = HANGING_RIGHT.map(([x, y, z]) => [-x, y, -5.6 - z]);

/** Sag at `t` (0..1) along the line. The sag ends just before the last link. */
const sag = (t: number) => -LINE_SAG * Math.sin(Math.PI * Math.min(1, t * 1.08));

function lineStrand(z: number, hookZ: number): Point[] {
  const last = HANGING_RIGHT.length - 1;
  return HANGING_RIGHT.map((_, i) => {
    const t = i / last;
    return [sag(t), START_Y + t * LINE_LENGTH, i === 0 ? hookZ : z];
  });
}
const LINE_RIGHT = lineStrand(-1.5, -1.8);
const LINE_LEFT = lineStrand(-4.1, -3.8);

/** Control points of both strands at layout `k` (0 hanging, 1 in line). */
export function strands(k: number): [right: Point[], left: Point[]] {
  // Depth moves first, so the strands never pass through each other as they converge.
  const kz = Math.min(1, k * 1.6);
  const blend = (from: readonly Point[], to: readonly Point[]): Point[] =>
    from.map((a, i) => [
      lerp(a[0], to[i][0], k),
      lerp(a[1], to[i][1], k),
      lerp(a[2], to[i][2], kz),
    ]);
  return [blend(HANGING_RIGHT, LINE_RIGHT), blend(HANGING_LEFT, LINE_LEFT)];
}

/** The point `s` mm along the in-line chain, midway between its strands, for framing. */
export function linePoint(s: number): Point {
  return [sag(clamp(s / LINE_LENGTH, 0, 1)), START_Y + s, -2.8];
}
