/** Layout breakpoints that JavaScript needs to know. The CSS uses the same values. */

/** Below this width the phone layout applies. */
const PHONE_MAX_WIDTH = 640;
export const isPhone = () => window.innerWidth < PHONE_MAX_WIDTH;

/**
 * Windows too short for the scroll scenes, whose parts would overlap: a phone on its side, or a
 * laptop zoomed in to 150%. They get the still layout. The script in the page's head,
 * src/head.ts, makes the same check before first paint.
 */
export const TOO_SHORT = '(orientation: landscape) and (max-height: 560px)';

/** What the 3D framing depends on: the canvas's size in CSS pixels, and the layout. */
export interface View {
  vw: number;
  vh: number;
  phone: boolean;
}

/**
 * Phones, upright tablets and other windows too narrow to set anything beside the open Compass.
 * The CSS writes it as `(max-width: 639px), (max-aspect-ratio: 13 / 10)`.
 */
export const isNarrow = ({ phone, vw, vh }: View) => phone || vw / vh <= 1.3;
