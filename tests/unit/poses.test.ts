import { describe, expect, it } from 'vitest';
import { CASE_RADIUS, PAIR_LEFT, PAIR_RIGHT } from '../../src/gl/dimensions';
import { basePose, POSE_KEYS, type Pose, viewHeight } from '../../src/gl/pose';
import type { View } from '../../src/lib/viewport';
import * as poses from '../../src/scenes/poses';
import { BOTTOM_ROW_HEIGHT, pageMargin, topRowHeight } from '../../src/ui/rows';

const views: [string, View][] = [
  ['laptop', { vw: 1440, vh: 900, phone: false }],
  ['wide desktop', { vw: 3440, vh: 1440, phone: false }],
  ['short laptop window', { vw: 1280, vh: 600, phone: false }],
  ['tablet', { vw: 1024, vh: 768, phone: false }],
  ['upright tablet', { vw: 768, vh: 1024, phone: false }],
  ['phone', { vw: 390, vh: 844, phone: true }],
  ['small phone', { vw: 320, vh: 568, phone: true }],
];

/** The pose a scene draws at progress `p`. */
const at = (draw: (view: View, p: number, out: Pose) => void, view: View, p: number) => {
  const pose = basePose();
  draw(view, p, pose);
  return pose;
};
const reserve = (view: View, p: number, out: Pose) => poses.reservePose(view, p, 0, out);

function expectSame(a: Pose, b: Pose, except: (keyof Pose)[] = []) {
  for (const key of POSE_KEYS) {
    if (!except.includes(key)) expect(a[key], key).toBeCloseTo(b[key], 6);
  }
}

describe.each(views)('on a %s', (_, view) => {
  it('each scene starts where the one before it ended', () => {
    // The sweep of light is off at any value below 0, and off at both of these seams.
    expectSame(poses.heroPose(view), at(poses.openPose, view, 0), ['sweep']);
    expectSame(at(poses.openPose, view, 1), at(poses.emptyPose, view, 0), ['sweep']);
    expectSame(at(poses.emptyPose, view, 1), at(poses.dotPose, view, 0), ['crystal']);
    expectSame(at(poses.timePose, view, 1), at(poses.finishesPose, view, 0));
    expectSame(at(poses.finishesPose, view, 1), at(reserve, view, 0));
  });

  it('every number in every pose is finite', () => {
    const scenes = [
      poses.openPose,
      poses.emptyPose,
      poses.dotPose,
      poses.timePose,
      poses.finishesPose,
      reserve,
    ];
    for (const draw of scenes) {
      for (let p = 0; p <= 1; p += 0.05) {
        const pose = at(draw, view, p);
        for (const key of POSE_KEYS) expect(Number.isFinite(pose[key]), key).toBe(true);
      }
    }
  });

  it('the chain in S6 always moves on, at about the pace of the page', () => {
    // Faster than a link's length per frame, it would seem to stand still. See poses.ts.
    const screens = view.phone ? 1.4 : 2; // the scene's scroll length, in screens
    const step = 0.01;
    for (let p = poses.TIME_IS_DARK; p < 0.67; p += step) {
      const now = at(poses.timePose, view, p);
      const next = at(poses.timePose, view, p + step);
      const pace = Math.abs(next.tx - now.tx) / viewHeight(now.dist) / (step * screens);
      expect(pace).toBeGreaterThan(0.8);
      expect(pace).toBeLessThan(1.6);
    }
  });

  it('the push into the dot never pulls back', () => {
    let last = Number.POSITIVE_INFINITY;
    for (let q = 0; q <= 1; q += 0.01) {
      const dist = poses.pushDist(view, q);
      expect(dist).toBeLessThanOrEqual(last + 1e-9);
      last = dist;
    }
  });

  it('the open Compass is never cropped at the sides', () => {
    const rests = {
      s2: poses.openEnd(view),
      s7: poses.finishesEnd(view),
      s8: poses.reserveEnd(view),
    };
    for (const [scene, { dist, sx }] of Object.entries(rests)) {
      const widthPerMm = view.vh / viewHeight(dist) / view.vw;
      expect(sx + PAIR_LEFT * widthPerMm, scene).toBeGreaterThan(0);
      expect(sx + PAIR_RIGHT * widthPerMm, scene).toBeLessThan(1);
    }
  });

  it('the closed Compass leaves a third of the width free', () => {
    for (const { dist } of [poses.heroPose(view), poses.timeEnd(view)]) {
      const width = ((2 * CASE_RADIUS) / viewHeight(dist)) * view.vh;
      expect(width / view.vw).toBeLessThan(2 / 3);
    }
  });

  it('TIME fits between the fixed rows', () => {
    const { centre, height } = poses.timeBand(view);
    expect(height).toBeGreaterThan(100);
    const margin = pageMargin(view.vw);
    expect(centre - height / 2).toBeGreaterThan(margin + topRowHeight(view));
    expect(centre + height / 2).toBeLessThan(view.vh - margin - BOTTOM_ROW_HEIGHT);
  });
});
