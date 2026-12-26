import { clamp01 } from './lib/math';

/**
 * Keeps the visitor's place across the reloads the site makes itself: when the window's new
 * shape needs a different layout, and when the graphics card has dropped the 3D.
 */

const KEY = 'guide-resume';

export interface Place {
  /** The scene's id, s1 to s8. */
  id: string;
  /** How far through the scene, 0..1. */
  progress: number;
}

/** Remembers a place for the next load of the page. */
export function keepPlace(place: Place) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(place));
  } catch {
    // Storage is blocked: the page starts from the top.
  }
}

export function reloadAt(place: Place) {
  keepPlace(place);
  location.reload();
}

/** The place kept before the last reload, if there was one. It can be taken only once. */
export function takePlace(): Place | null {
  try {
    const stored = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (!stored) return null;
    const { id, progress } = JSON.parse(stored) as Partial<Place>;
    if (typeof id !== 'string' || typeof progress !== 'number' || Number.isNaN(progress)) {
      return null;
    }
    return { id, progress: clamp01(progress) };
  } catch {
    return null;
  }
}
