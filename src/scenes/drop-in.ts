import { DEG, smoothstep, span } from '../lib/math';

/**
 * The drop-in: the Compass falls into frame on its chain, the chain catches it with a small
 * bounce, the catch kicks off a swing, and the twist it came in with unwinds. Every part is
 * damped, and all of it is over by DROP_SECONDS.
 */

export const DROP_SECONDS = 4.6;
/** When the chain goes taut. */
export const CATCH_AT = 0.72;
/** The remaining movement is eased to nothing over the last stretch. */
const SETTLE_SECONDS = 1.2;

export interface DropIn {
  /** Height above the resting place, in mm. */
  drop: number;
  /** Swing about the jump ring, in radians. */
  swing: number;
  /** Turn about the chain, in radians. */
  twist: number;
}

const AT_REST: Readonly<DropIn> = { drop: 0, swing: 0, twist: 0 };

/** A damped oscillation: `period` seconds per swing, fading by a factor of e every `decay`. */
const ringing = (t: number, period: number, decay: number) =>
  Math.exp(-t / decay) * Math.sin((2 * Math.PI * t) / period);

/** The offsets `t` seconds in, falling from `height` mm above the resting place. */
export function dropIn(t: number, height: number): DropIn {
  if (t >= DROP_SECONDS) return AT_REST;
  const settle = 1 - smoothstep(span(t, DROP_SECONDS - SETTLE_SECONDS, DROP_SECONDS));
  const twist = 26 * DEG * Math.cos((2 * Math.PI * t) / 2.4) * Math.exp(-t / 1.25) * settle;
  if (t < CATCH_AT) return { drop: height * (1 - (t / CATCH_AT) ** 2), swing: 0, twist };
  const since = t - CATCH_AT;
  return {
    drop: -4.5 * ringing(since, 0.48, 0.2),
    swing: 8 * DEG * ringing(since, 1.7, 1.25) * settle,
    twist,
  };
}
