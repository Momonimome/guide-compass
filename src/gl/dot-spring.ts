import { clamp } from '../lib/math';
import { DIAL_RADIUS, DOT_RADIUS } from './dimensions';

/** Furthest the dot rests from the dial's centre when the pointer is far away, in mm. */
const REACH = 12.5;
/** The spring may overshoot, but never past the dial's edge. */
const LIMIT = DIAL_RADIUS - DOT_RADIUS - 0.65;
/** Below this offset and speed (mm, mm/s) the dot counts as at rest. */
const REST = 0.004;

/**
 * The enamel dot leans toward the pointer. Far away it rests near the rim on the pointer's
 * side; over the dial it slides under the pointer. A lightly underdamped spring gives it the
 * weight of a bead. In calm mode the spring is overdamped, so it never bounces.
 *
 * Positions are in millimetres from the dial's centre, y up.
 */
export class DotSpring {
  x = 0;
  y = 0;
  private vx = 0;
  private vy = 0;
  private lastStep = 0;
  private readonly stiffness: number;
  private readonly damping: number;

  constructor(calm: boolean) {
    this.stiffness = calm ? 50 : 110;
    const ratio = calm ? 1.15 : 0.5; // 1 is critically damped
    this.damping = 2 * ratio * Math.sqrt(this.stiffness);
  }

  /** Back to the centre at once. */
  reset() {
    this.x = this.y = this.vx = this.vy = 0;
  }

  /** Keeps the clock running while nothing is drawn, so the next step is not a leap. */
  idle(now: number) {
    this.lastStep = now;
  }

  /**
   * Advances to `now` (ms). `pointer` is the pointer's offset from the dial's centre in mm,
   * or null when there is none. Returns true while the dot is still moving.
   */
  step(now: number, pointer: { x: number; y: number } | null): boolean {
    const dt = clamp((now - this.lastStep) / 1000, 0, 1 / 20);
    this.lastStep = now;

    let goalX = 0;
    let goalY = 0;
    const away = pointer ? Math.hypot(pointer.x, pointer.y) : 0;
    if (pointer && away > 1e-3) {
      const reach = REACH * Math.tanh((away * 0.7) / REACH);
      goalX = (pointer.x / away) * reach;
      goalY = (pointer.y / away) * reach;
    }

    // Two half steps keep the spring stable at low frame rates.
    const h = dt / 2;
    for (let i = 0; i < 2; i++) {
      this.vx += (this.stiffness * (goalX - this.x) - this.damping * this.vx) * h;
      this.vy += (this.stiffness * (goalY - this.y) - this.damping * this.vy) * h;
      this.x += this.vx * h;
      this.y += this.vy * h;
    }
    this.stopAtRim();

    const moving =
      Math.abs(goalX - this.x) + Math.abs(goalY - this.y) > REST ||
      Math.abs(this.vx) + Math.abs(this.vy) > REST;
    if (!moving) {
      this.x = goalX;
      this.y = goalY;
      this.vx = this.vy = 0;
    }
    return moving;
  }

  /** Holds the dot inside the dial and removes any speed pointing further out. */
  private stopAtRim() {
    const r = Math.hypot(this.x, this.y);
    if (r <= LIMIT) return;
    const nx = this.x / r;
    const ny = this.y / r;
    this.x = nx * LIMIT;
    this.y = ny * LIMIT;
    const outward = this.vx * nx + this.vy * ny;
    if (outward > 0) {
      this.vx -= outward * nx;
      this.vy -= outward * ny;
    }
  }
}
