import type { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';
import type { Pose } from '../gl/pose';
import type { Stage } from '../gl/stage';
import type { View } from '../lib/viewport';
import type { Cursor } from '../ui/cursor';
import type { Theme } from '../ui/theme';

/** What every scene is given. The view and scroll position are kept up to date. */
export interface SceneContext extends View {
  stage: Stage;
  cursor: Cursor;
  /** Smooth scrolling; null on touch and in calm mode, where scrolling is native. */
  lenis: Lenis | null;
  /** Reduced motion: the same story with nothing moving on its own. */
  calm: boolean;
  /** Scroll position at the start of this frame. */
  scroll: number;
  /** Scroll length in px for a pinned scene, from viewport-height units. Shorter on phones. */
  scrollLength(vhUnits: number): number;
  /** Scrolls the page there at once. */
  jumpTo(y: number): void;
}

/** The scroll-scrubbed core of a scene, made by `scrubbed()`. */
export interface Track {
  readonly id: string;
  readonly el: HTMLElement;
  readonly trigger: ScrollTrigger;
  /** Smoothed progress through the scene, 0..1. */
  progress(): number;
}

export interface Scene extends Track {
  /** Colours of the fixed interface at progress `p`. */
  theme(p: number): Theme;
  /** Scroll position the pager and menu bring the visitor to. */
  landing(): number;
  /** Writes the 3D frame at progress `p`. */
  pose?(p: number, out: Pose): void;
  /** Whether the 3D canvas shows at progress `p`. Without it, the canvas is off. */
  showsStage?(p: number): boolean;
  /** Per-frame work outside the 3D canvas. */
  update?(p: number): void;
  /** Called after the viewport has changed size. */
  resize?(): void;
}

/** The size the visitor picked in S7, carried on into S8. */
export interface ProductSize {
  scale: number;
  mm: number;
}
