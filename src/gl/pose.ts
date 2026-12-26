import { DEG, lerp, lerpLog } from '../lib/math';

/**
 * A pose is everything a scene can say about one 3D frame. Scenes are pure functions from
 * scroll progress to a pose; the stage turns the pose into a picture. Angles are in radians
 * and lengths in millimetres unless noted.
 */
export interface Pose {
  /** Camera target, in world space. */
  tx: number;
  ty: number;
  tz: number;
  /** Where the target sits on screen, 0..1 from the top left. */
  sx: number;
  sy: number;
  /** Camera distance from the target. */
  dist: number;
  yaw: number;
  pitch: number;
  roll: number;
  /** Lid angle in degrees: 0 closed, 150 open. */
  lid: number;
  /** Chain layout: 0 hanging, 1 laid out in a line. */
  layout: number;
  /** Idle swing, as a share of its full 2.2 degrees. */
  sway: number;
  /** Turn toward the pointer, as a share of its full 7 degrees. */
  parallax: number;
  /** Product size: 1 is 40 mm. */
  scale: number;
  /** Drop-in: how far the pendant is raised above its resting place. */
  drop: number;
  /** Drop-in: extra swing. */
  swing: number;
  /** Strength of the crystal's reflections, 0..1. */
  crystal: number;
  /** 1 turns the glossy dot into flat brand red, ready to hand over to the DOM. */
  dotFlat: number;
  /** Position of the light sweeping across the lid, 0..1. Below 0 it is off. */
  sweep: number;
  /** How far the dot may lean toward the pointer, 0..1. */
  follow: number;
}

export const basePose = (): Pose => ({
  tx: 0,
  ty: 0,
  tz: 0,
  sx: 0.5,
  sy: 0.5,
  dist: 240,
  yaw: 0,
  pitch: 0,
  roll: 0,
  lid: 0,
  layout: 0,
  sway: 0,
  parallax: 0,
  scale: 1,
  drop: 0,
  swing: 0,
  crystal: 1,
  dotFlat: 0,
  sweep: -1,
  follow: 0,
});

export const POSE_KEYS = Object.keys(basePose()) as readonly (keyof Pose)[];

/** Blends two poses into `out`. The camera distance blends in log space. */
export function lerpPose(a: Pose, b: Pose, t: number, out: Pose): Pose {
  for (const key of POSE_KEYS) out[key] = lerp(a[key], b[key], t);
  out.dist = lerpLog(a.dist, b.dist, t);
  return out;
}

// ---------- Camera ----------

/** Vertical field of view, in degrees. A long lens, as product photography uses. */
export const FOV = 28;
const HALF_FOV_TAN = Math.tan((FOV / 2) * DEG);

/** Camera distance at which something `mm` tall fills the share `frac` of the viewport height. */
export const distFor = (mm: number, frac: number) => mm / (2 * frac * HALF_FOV_TAN);

/** Height of the viewport in millimetres, at the target's depth. */
export const viewHeight = (dist: number) => 2 * dist * HALF_FOV_TAN;
