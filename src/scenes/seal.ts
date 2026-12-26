import type { Stage } from '../gl/stage';
import { Orbit } from '../ui/orbit';

/**
 * S3's closing sentence, set as a seal around the enamel dot. S3 writes it; S4 carries it on
 * into the push, turning, and lets it go.
 */
export class Seal {
  /** How much of the sentence S3 has written, 0..1. */
  written = 0;
  private readonly orbit: Orbit;

  constructor(
    private readonly stage: Stage,
    phone: boolean,
  ) {
    this.orbit = new Orbit({
      top: [{ text: 'We took everything off the dial.' }],
      bottom: [{ text: 'What’s left is you.', italic: true }],
      size: [14, 30],
      gap: phone ? 12 : 16,
    });
  }

  /** Draws the seal around the dot, wherever it is on screen. `turn` is in degrees. */
  draw(turn: number, opacity: number) {
    if (this.written <= 0 || opacity <= 0 || !this.stage.isEnabled) {
      this.orbit.hide();
      return;
    }
    this.orbit.draw(this.stage.dotScreen(), { turn, written: this.written, opacity });
  }
}
