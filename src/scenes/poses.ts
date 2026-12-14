import { basePose, distFor, lerpPose, type Pose } from '../gl/stage';
import { Chain } from '../gl/chain';
import { CASE_TOP_Y, CASE_BOTTOM_Y } from '../gl/compass';
import { Vector3 } from 'three';

/*
 * The 3D frame of every scene, as pure functions of viewport and progress.
 * Shared by the live scroll scenes and the poster capture.
 */

export interface View { vw: number; vh: number; phone: boolean }

const D = Math.PI / 180;
const TAN = Math.tan(14 * D);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
// GSAP naming: power1 = quad, power2 = cubic, power3 = quart.
export const ease = {
  p1io: (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  p2io: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  p3o: (t: number) => 1 - Math.pow(1 - t, 4),
  p2o: (t: number) => 1 - Math.pow(1 - t, 3),
  p2i: (t: number) => t * t * t,
};
const pxPerMm = (v: View, dist: number) => v.vh / (2 * dist * TAN);

// Horizontal extent of the open lid + case pair, in mm from the dial centre (lid open, face-on).
const PAIR_LEFT = -54.8, PAIR_RIGHT = 20;
const PAIR_MID = (PAIR_LEFT + PAIR_RIGHT) / 2;

/** Centre the lid + case pair horizontally; returns sx for the dial centre. */
function pairCentredX(v: View, dist: number) {
  return 0.5 - (PAIR_MID * pxPerMm(v, dist)) / v.vw;
}

// ---------- S1 ----------
export function hero(v: View): Pose {
  const p = basePose();
  p.dist = distFor(CASE_TOP_Y - CASE_BOTTOM_Y, v.phone ? 0.38 : 0.44);
  p.sx = 0.5;
  p.sy = v.phone ? 0.56 : 0.58;
  p.yaw = -18 * D;
  p.pitch = 6 * D;
  p.sway = 1;
  p.parallax = 1;
  return p;
}

// ---------- S2 ----------
export function s2End(v: View): Pose {
  const p = basePose();
  p.lid = 150;
  p.follow = 1; // once the lid is open, the dot leans toward the visitor
  if (v.phone) {
    p.dist = distFor(40, (0.46 * v.vw) / v.vh);
    p.sx = pairCentredX(v, p.dist);
    p.sy = 0.5;
  } else {
    p.dist = distFor(40, 0.5);
    p.sx = 0.6;
    p.sy = 0.52;
  }
  return p;
}

export function s2(v: View, t: number, out: Pose) {
  const a = hero(v), b = s2End(v);
  const cam = ease.p2io(seg(t, 0.08, 0.92));
  const pos = ease.p2io(seg(t, 0.08, 0.3));
  lerpPose(a, b, cam, out);
  out.sx = a.sx + (b.sx - a.sx) * pos;
  out.sy = a.sy + (b.sy - a.sy) * pos;
  out.lid = 150 * ease.p3o(seg(t, 0.3, 0.75));
  out.sway = 1 - seg(t, 0.0, 0.3);
  out.parallax = 1 - seg(t, 0.0, 0.3);
  out.sweep = t >= 0.75 && t <= 0.92 ? seg(t, 0.75, 0.92) : -1;
  return out;
}

// ---------- S3 + S4: one unbroken push from the S2 frame into the dot ----------
// Combined push parameter q runs over S3 (8%..100% of 250vh) and S4 (0..40% of 200vh).
const S3_PUSH = 0.92 * 250, S4_PUSH = 0.4 * 200, PUSH = S3_PUSH + S4_PUSH;
const Q40 = (0.32 * 250) / PUSH; // S3 at 40%: the dial is 1.15 x the viewport diagonal
const Q_S3 = S3_PUSH / PUSH; // end of S3

/** Dot diameter in px at the end of S3: small enough for the sentence to sit under it. */
export function s3DotPx(v: View) {
  const diag = Math.hypot(v.vw, v.vh);
  const macroDot = (4.2 / 35) * 1.15 * diag;
  return Math.max(0.3 * Math.min(v.vw, v.vh), 1.1 * macroDot);
}
const distForDot = (v: View, px: number) => (4.2 * v.vh) / (2 * TAN * px);

/** Monotone cubic (Fritsch-Carlson) through knots, flat at the first knot. */
function monotone(xs: number[], ys: number[], x: number) {
  const n = xs.length;
  const d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m.push(0);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  m.push(d[n - 2]);
  let i = 0;
  while (i < n - 2 && x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i], t = clamp01((x - xs[i]) / h), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
}

export function pushDist(v: View, q: number) {
  const diag = Math.hypot(v.vw, v.vh);
  const a = Math.log(s2End(v).dist);
  const macro = Math.log(distFor(35, (1.15 * diag) / v.vh));
  const mid = Math.log(distForDot(v, s3DotPx(v)));
  // The dot (4.2 wide) covers the whole viewport.
  const red = Math.log(distForDot(v, diag / 0.85));
  return Math.exp(monotone([0, Q40, Q_S3, 1], [a, macro, mid, red], clamp01(q)));
}

export function s3(v: View, t: number, out: Pose) {
  const b = s2End(v);
  Object.assign(out, b);
  const pos = ease.p1io(seg(t, 0.08, 0.2));
  out.sx = b.sx + (0.5 - b.sx) * pos;
  out.sy = b.sy + (0.5 - b.sy) * pos;
  out.dist = pushDist(v, (seg(t, 0.08, 1) * S3_PUSH) / PUSH);
  out.crystal = 1 - seg(t, 0.08, 0.26);
  // The dot returns to the centre before the push into it begins.
  out.follow = 1 - seg(t, 0, 0.08);
  return out;
}

export function s4(v: View, t: number, out: Pose) {
  s3(v, 1, out);
  out.dist = pushDist(v, (S3_PUSH + seg(t, 0, 0.4) * S4_PUSH) / PUSH);
  out.crystal = 0;
  out.dotFlat = seg(t, 0.18, 0.37);
  return out;
}

// ---------- S6: side tracking shot along the chain ----------
const v3 = new Vector3();
function chainWorld(s: number) {
  Chain.linePoint(s, v3);
  // Pendant rolled +90 degrees: local (x, y) -> world (-y, x).
  return { x: -v3.y, y: v3.x, z: v3.z };
}

export function s6End(v: View): Pose {
  const p = basePose();
  p.roll = 90 * D;
  p.layout = 1;
  const caseFrac = v.phone ? Math.min(0.46, (0.62 * v.vw) / v.vh) : 0.46;
  p.dist = distFor(40, caseFrac);
  p.sx = v.phone ? 0.62 : 0.7;
  p.sy = 0.5;
  return p;
}

export function s6(v: View, t: number, out: Pose) {
  const end = s6End(v);
  Object.assign(out, end);
  const macro = distFor(2.15, 0.09); // one link is 9% of the viewport height
  const s = 250 - 242 * seg(t, 0.2, 0.8);
  const c = chainWorld(s);
  const k = ease.p2o(seg(t, 0.8, 0.92));
  out.tx = c.x * (1 - k);
  out.ty = c.y * (1 - k);
  out.tz = c.z * (1 - k);
  out.sx = 0.5 + (end.sx - 0.5) * k;
  out.sy = 0.5;
  out.dist = Math.exp(Math.log(macro) + (Math.log(end.dist) - Math.log(macro)) * k);
  return out;
}

// ---------- S7 ----------
export function s7(v: View): Pose {
  const p = basePose();
  p.lid = 150;
  p.follow = 1;
  p.yaw = -12 * D;
  p.sway = 1;
  p.parallax = 1;
  if (v.phone) {
    p.dist = distFor(40, (0.42 * v.vw) / v.vh);
    p.sx = pairCentredX(v, p.dist) - 0.02;
    p.sy = 0.47; // clear of the three-line title above, and of the pills below
  } else {
    p.dist = distFor(40, 0.4);
    p.sx = 0.58;
    p.sy = 0.54;
  }
  return p;
}

// ---------- S8 ----------
export function s8(v: View): Pose {
  const p = basePose();
  p.lid = 150;
  p.follow = 1;
  p.sway = 1 / 2.2; // idle sway reduced to 1 degree
  p.parallax = 0.4;
  if (v.phone) {
    p.dist = distFor(40, (0.4 * v.vw) / v.vh);
    p.sx = pairCentredX(v, p.dist);
    p.sy = 0.38;
  } else {
    p.dist = distFor(40, 0.34);
    p.sx = 0.56;
    p.sy = 0.4;
  }
  return p;
}
