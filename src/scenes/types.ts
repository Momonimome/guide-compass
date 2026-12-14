import type Lenis from 'lenis';
import type { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Stage, Pose } from '../gl/stage';
import type { Cursor } from '../ui/cursor';
import type { Theme } from '../ui/theme';

export interface Ctx {
  stage: Stage;
  lenis: Lenis | null;
  cursor: Cursor;
  /** Under 640px wide. */
  phone: boolean;
  /** Reduced motion asked for: same story, no autonomous movement, no dive into the dot. */
  calm: boolean;
  vw: number;
  vh: number;
  /** Scene length in px: vh units, 70% on phones. */
  len(vhUnits: number): number;
}

export interface Scene {
  id: string;
  el: HTMLElement;
  /** Drives progress (smoothed when scrubbed). */
  st: ScrollTrigger;
  /** Smoothed progress 0..1. */
  progress(): number;
  /** 3D frame at progress p. Scenes without one leave the canvas hidden. */
  pose?(p: number, out: Pose): void;
  /** Is the 3D canvas on at progress p? */
  canvas?(p: number): boolean;
  theme(p: number): Theme;
  /** Per-frame DOM work while near the viewport. */
  update?(p: number): void;
  /** Scroll position at which the scene starts (pager, nav). */
  start(): number;
}
