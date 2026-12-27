import { linePoint } from '../gl/chain-path';
import {
  DIAL_RADIUS,
  DOT_RADIUS,
  LID_OPEN,
  PAIR_LEFT,
  PAIR_RIGHT,
  PENDANT_BOTTOM,
  PENDANT_TOP,
} from '../gl/dimensions';
import { basePose, distFor, lerpPose, type Pose, viewHeight } from '../gl/pose';
import { clamp, clamp01, DEG, ease, lerp, lerpLog, monotoneCubic, span } from '../lib/math';
import { isNarrow, type View } from '../lib/viewport';
import { BOTTOM_ROW_HEIGHT, pageMargin, topRowHeight } from '../ui/rows';

/**
 * The 3D frame of every scene, as pure functions of the viewport and the scene's progress.
 * The live scroll scenes and the poster renders share them, so the two always match.
 */

const CASE_MM = 40;

/** Screen x for the dial that centres the open pair, lid and case, in the viewport. */
function centrePair(view: View, dist: number) {
  const pxPerMm = view.vh / viewHeight(dist);
  return 0.5 - (((PAIR_LEFT + PAIR_RIGHT) / 2) * pxPerMm) / view.vw;
}

/** Camera distance at which the case spans the share `frac` of the viewport's width. */
const distForWidth = (view: View, frac: number) => distFor(CASE_MM, (frac * view.vw) / view.vh);

/** As large as it may be: `high` of the viewport's height, but never more than `wide` of its width. */
const fitCase = (view: View, high: number, wide: number) =>
  Math.max(distFor(CASE_MM, high), distForWidth(view, wide));

// ---------- S1 · Look within ----------

export function heroPose(view: View): Pose {
  const dist = distFor(PENDANT_TOP - PENDANT_BOTTOM, view.phone ? 0.38 : 0.44);
  return {
    ...basePose(),
    dist: view.phone ? dist : Math.max(dist, distForWidth(view, 0.36)),
    sy: isNarrow(view) ? 0.56 : 0.58,
    yaw: -18 * DEG,
    pitch: 6 * DEG,
    sway: 1,
    parallax: 1,
  };
}

// ---------- S2 · Open ----------

export function openEnd(view: View): Pose {
  const pose = { ...basePose(), lid: LID_OPEN, follow: 1 };
  if (isNarrow(view)) {
    const dist = fitCase(view, 0.5, view.phone ? 0.46 : 0.42);
    return { ...pose, dist, sx: centrePair(view, dist) };
  }
  return { ...pose, dist: fitCase(view, 0.5, 0.34), sx: 0.6, sy: 0.52 };
}

/** The camera closes in, then the lid swings open, then light sweeps across its engraving. */
export function openPose(view: View, p: number, out: Pose) {
  const from = heroPose(view);
  const to = openEnd(view);
  lerpPose(from, to, ease.cubicInOut(span(p, 0.08, 0.92)), out);
  const slide = ease.cubicInOut(span(p, 0.08, 0.3));
  out.sx = lerp(from.sx, to.sx, slide);
  out.sy = lerp(from.sy, to.sy, slide);
  out.lid = LID_OPEN * ease.quartOut(span(p, 0.3, 0.75));
  out.sway = out.parallax = 1 - span(p, 0, 0.3);
  out.sweep = p >= 0.75 && p <= 0.92 ? span(p, 0.75, 0.92) : -1;
}

// ---------- S3 · Empty, S4 · The dot: one unbroken push into the dot ----------

/** Scroll lengths, in viewport heights, over which each scene pushes. */
const EMPTY_PUSH = 0.92 * 2.5;
const DOT_PUSH = 0.4 * 2;
const PUSH = EMPTY_PUSH + DOT_PUSH;

const diagonal = (view: View) => Math.hypot(view.vw, view.vh);

/** Camera distance at which `mm` at the dial spans `px` on screen. */
const distForPx = (view: View, mm: number, px: number) => distFor(mm, px / view.vh);

/** The dot's diameter on screen at the end of S3: small enough for words to circle it. */
function sealedDotSize(view: View) {
  const dotShare = DOT_RADIUS / DIAL_RADIUS;
  return Math.max(0.3 * Math.min(view.vw, view.vh), 1.27 * dotShare * diagonal(view));
}

/** Camera distance along the push, `q` from 0 (the open Compass) to 1 (nothing but red). */
export function pushDist(view: View, q: number) {
  const knots: [q: number, dist: number][] = [
    [0, openEnd(view).dist],
    // The dial has outgrown the screen: a field of brushed grey.
    [(0.32 * 2.5) / PUSH, distForPx(view, 2 * DIAL_RADIUS, 1.15 * diagonal(view))],
    [EMPTY_PUSH / PUSH, distForPx(view, 2 * DOT_RADIUS, sealedDotSize(view))],
    // The dot covers the whole screen, corners included.
    [1, distForPx(view, 2 * DOT_RADIUS, diagonal(view) / 0.85)],
  ];
  const logDist = monotoneCubic(
    knots.map(([at]) => at),
    knots.map(([, dist]) => Math.log(dist)),
    clamp01(q),
  );
  return Math.exp(logDist);
}

export function emptyPose(view: View, p: number, out: Pose) {
  const from = openEnd(view);
  Object.assign(out, from);
  const centring = ease.quadInOut(span(p, 0.08, 0.2));
  out.sx = lerp(from.sx, 0.5, centring);
  out.sy = lerp(from.sy, 0.5, centring);
  out.dist = pushDist(view, (span(p, 0.08, 1) * EMPTY_PUSH) / PUSH);
  out.crystal = 1 - span(p, 0.08, 0.26);
  // The dot is back at the centre before the push toward it begins.
  out.follow = 1 - span(p, 0, 0.08);
}

export function dotPose(view: View, p: number, out: Pose) {
  emptyPose(view, 1, out);
  out.dist = pushDist(view, (EMPTY_PUSH + span(p, 0, 0.4) * DOT_PUSH) / PUSH);
  out.crystal = 0;
  out.dotFlat = span(p, 0.18, 0.37);
}

// ---------- S6 · Time ----------

/** The size of large serif lines, --accent in tokens.css. */
const accentSize = (vw: number) => clamp(0.023 * vw, 22, 40);

/** The Compass at rest in S6, as a share of the width of a narrow screen. */
const timeWidth = (view: View) => (view.phone ? 0.5 : 0.42);
/** On phones, S6's copy and the fixed row below it take this much of the screen's height, in px. */
const PHONE_COPY = 190;

/**
 * The band of the screen TIME may fill, in px. On wide screens it lies between the top row and
 * a strip kept clear for the copy, so no small text ever crosses a letter. On phones it is in
 * the middle, or higher where the Compass below it would otherwise cover the copy.
 */
export function timeBand(view: View) {
  const margin = pageMargin(view.vw);
  const gap = clamp(0.024 * view.vh, 12, 26);
  const top = margin + topRowHeight(view) + gap;
  if (view.phone) {
    const centre = Math.min(view.vh / 2, view.vh - PHONE_COPY - timeWidth(view) * view.vw);
    return { centre, height: 2 * (centre - top) };
  }
  const copy = Math.max(1.1 * accentSize(view.vw), 50);
  const bottom = view.vh - (margin + BOTTOM_ROW_HEIGHT + gap + copy + gap);
  return { centre: (top + bottom) / 2, height: bottom - top };
}

export function timeEnd(view: View): Pose {
  const pose = { ...basePose(), roll: 90 * DEG, layout: 1 };
  const line = timeBand(view).centre / view.vh;
  if (isNarrow(view)) {
    // The Compass is as wide as two letters here. It comes to rest half its height lower, over
    // the foot of them, so that TIME stays readable.
    const dist = fitCase(view, 0.46, timeWidth(view));
    return { ...pose, dist, sx: 0.62, sy: line + CASE_MM / 2 / viewHeight(dist) };
  }
  return { ...pose, dist: distFor(CASE_MM, 0.46), sx: 0.7, sy: line };
}

/** The black circle has covered the screen by this point of S6, and the chain appears. */
export const TIME_IS_DARK = 0.12;
/** The camera is at rest from here on. */
const TIME_AT_REST = 0.92;
/**
 * How much of the chain passes by, in mm. At this length the links move about as fast as the
 * page scrolls. Much faster, and they would jump a whole link or more between two frames; as
 * all links look alike, the chain would then seem to stand still or to run backwards.
 */
const chainTracked = (view: View) => (view.phone ? 38 : 54); // the scene is shorter on phones

/** Tracks along the chain in close-up, then pulls back to find the Compass at its end. */
export function timePose(view: View, p: number, out: Pose) {
  const end = timeEnd(view);
  Object.assign(out, end);
  // The pendant is rolled a quarter turn, so the chain's (x, y) is (-y, x) in the world. The
  // tracking goes on during the arrival, so the chain never stops on the way.
  const [x, y, z] = linePoint(chainTracked(view) * (1 - span(p, TIME_IS_DARK, TIME_AT_REST)));
  // First back, then across: the Compass comes into view close to its final size, and does not
  // sweep over the copy.
  const back = ease.cubicInOut(span(p, 0.68, 0.84));
  const arrive = ease.cubicInOut(span(p, 0.72, TIME_AT_REST));
  out.tx = lerp(-y, 0, arrive);
  out.ty = lerp(x, 0, arrive);
  out.tz = lerp(z, 0, arrive);
  out.sx = lerp(0.5, end.sx, arrive);
  out.sy = lerp(timeBand(view).centre / view.vh, end.sy, arrive);
  const closeUp = distFor(2.15, 0.09); // one link is 9% of the viewport's height
  out.dist = lerpLog(closeUp, end.dist, back);
}

// ---------- S7 · Finishes ----------

export function finishesEnd(view: View): Pose {
  const pose = {
    ...basePose(),
    lid: LID_OPEN,
    follow: 1,
    yaw: -12 * DEG,
    sway: 1,
    parallax: 1,
  };
  if (isNarrow(view)) {
    // Clear of the title above and the controls below, with room for the ruler.
    const dist = fitCase(view, 0.39, view.phone ? 0.385 : 0.36);
    return { ...pose, dist, sx: centrePair(view, dist) - (view.phone ? 0.075 : 0.05), sy: 0.47 };
  }
  // Clear of the controls on either side.
  return { ...pose, dist: fitCase(view, 0.39, 0.26), sx: 0.6, sy: 0.625 };
}

/** The Compass turns upright out of S6, and its lid opens on the way. */
export function finishesPose(view: View, p: number, out: Pose) {
  lerpPose(timeEnd(view), finishesEnd(view), ease.cubicInOut(p), out);
  out.lid = LID_OPEN * ease.quartOut(span(p, 0.25, 1));
}

// ---------- S8 · Reserve ----------

export function reserveEnd(view: View): Pose {
  const pose = { ...basePose(), lid: LID_OPEN, follow: 1, sway: 1 / 2.2, parallax: 0.4 };
  const dist = view.phone ? distForWidth(view, 0.4) : fitCase(view, 0.34, 0.4);
  const isShort = view.vh <= 700; // the title is closer there (s8-reserve.css)
  return { ...pose, dist, sx: centrePair(view, dist), sy: view.phone || isShort ? 0.38 : 0.4 };
}

/** `above` is how far the section has scrolled past the top of the screen, in screens. */
export function reservePose(view: View, p: number, above: number, out: Pose) {
  lerpPose(finishesEnd(view), reserveEnd(view), ease.cubicInOut(p), out);
  if (above <= 0) return;
  // The Compass leaves with the page as the footer enters, and its lid swings shut while it
  // is still in view.
  out.sy -= above;
  out.lid = LID_OPEN * (1 - ease.cubicInOut(span(above, 0.02, 0.32)));
}
