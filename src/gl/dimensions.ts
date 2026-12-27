/**
 * The Compass's measurements, in millimetres, for the 40 mm size. One scene unit is one
 * millimetre. The origin is the centre of the dial face; the dial faces +Z and the bow is at +Y.
 */

export const CASE_RADIUS = 20;
/** The 35 mm size is the same model, scaled. */
export const SCALE_35 = 35 / 40;

export const DIAL_RADIUS = 17.55;
export const BEZEL_INNER_RADIUS = 17.6;

export const DOT_RADIUS = 2.1;
/** Height of the enamel dome above the dial. */
export const DOT_HEIGHT = 1.3;
/** How far the dome's shadow reaches. It is centred, so it is the same on every side. */
export const DOT_SHADOW_RADIUS = DOT_RADIUS * 1.8;

/** Lid angle, in degrees, when fully open. */
export const LID_OPEN = 150;

/** Vertical extent of the pendant without its chain: top of the bow to the bottom of the case. */
export const PENDANT_TOP = 32.7;
export const PENDANT_BOTTOM = -CASE_RADIUS;

/** Horizontal extent of the open pair, lid and case, seen face on. */
export const PAIR_LEFT = -54.8;
export const PAIR_RIGHT = CASE_RADIUS;

/** Top of the jump ring: the point the pendant swings from. */
export const PIVOT_Y = 35.25;
export const PIVOT_Z = -2.8;
