/**
 * Keeps the visitor's place across the reloads the site makes itself (a phone rotating
 * between the phone, desktop and still layouts). One session entry, read once.
 */
const KEY = 'guide-resume';

export type Spot = { id: string; p: number };

export function reloadAt(spot: Spot) {
  try { sessionStorage.setItem(KEY, JSON.stringify(spot)); } catch { /* storage blocked: start at the top */ }
  location.reload();
}

export function takeSpot(): Spot | null {
  try {
    const v = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    const s = v ? (JSON.parse(v) as Spot) : null;
    return s && typeof s.id === 'string' && Number.isFinite(s.p) ? s : null;
  } catch {
    return null;
  }
}

/** Short landscape touch screens (phones on their side) get the still layout. */
export const SIDEWAYS = '(pointer: coarse) and (orientation: landscape) and (max-height: 500px)';
