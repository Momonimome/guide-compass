import { clamp, clamp01, span } from '../lib/math';
import type { View } from '../lib/viewport';

/** The page margin, --m in tokens.css. */
export const pageMargin = (vw: number) => clamp(0.022 * vw, 16, 40);

/** Heights of the fixed rows of interface at the top and bottom of the screen, in px. */
export const topRowHeight = (view: View) => (view.phone ? 34 : 42);
export const BOTTOM_ROW_HEIGHT = 34;

/** Distance over which a block fades as it nears a row, in px. */
const FADE = 48;

/**
 * Blocks that scroll with their section, faded so that they never slide across the fixed
 * rows: each fades in once it is clear of the bottom row and out before it meets the top one.
 */
export class ClearOfRows {
  private blocks: { el: HTMLElement; top: number; bottom: number }[] = [];

  constructor(
    private readonly section: HTMLElement,
    private readonly elements: HTMLElement[],
    private readonly view: View,
  ) {
    this.measure();
  }

  /**
   * For blocks with controls in them, which Tab reaches even when they have faded: `toRest`
   * then scrolls the section to where it rests and every block shows.
   */
  showOnFocus(toRest: () => void) {
    this.section.addEventListener('focusin', ({ target }) => {
      const block = this.elements.find((el) => el.contains(target as Node));
      // A frame later, after the browser's own scroll to the focused control.
      if (block && isFaded(block)) requestAnimationFrame(toRest);
    });
  }

  /** Reads where the blocks sit in their section. Call again after a resize. */
  measure() {
    const origin = this.section.getBoundingClientRect().top;
    this.blocks = this.elements.map((el) => {
      const { top, bottom } = el.getBoundingClientRect();
      return { el, top: top - origin, bottom: bottom - origin };
    });
  }

  /**
   * `offset` is the section's top edge on screen; 0 is at rest, with every block shown.
   * `limit` caps the opacity, for a scene that has more to fade around.
   */
  update(offset: number, limit = 1) {
    const { view } = this;
    const margin = pageMargin(view.vw);
    const topLimit = margin + topRowHeight(view);
    const bottomLimit = window.innerHeight - margin - BOTTOM_ROW_HEIGHT;
    const atRest = 1 - span(Math.abs(offset) / view.vh, 0.02, 0.06);
    for (const { el, top, bottom } of this.blocks) {
      const clearance = Math.min(top + offset - topLimit, bottomLimit - (bottom + offset));
      const opacity = Math.min(limit, Math.max(atRest, clamp01(clearance / FADE)));
      // Opacity, not visibility, which would take the controls away from the keyboard.
      el.style.opacity = opacity.toFixed(3);
      el.style.pointerEvents = isFaded(el) ? 'none' : '';
    }
  }
}

/** Too faint to be used. */
const isFaded = (el: HTMLElement) => Number(el.style.opacity) < 0.5;
