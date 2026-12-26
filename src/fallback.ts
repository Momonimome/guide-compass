/**
 * Reloads into the still layout after the 3D has failed to run. The flag is read and cleared
 * by src/head.ts, so it lasts for one page load: a single bad moment of the graphics card must
 * not leave a visitor on the still version for good.
 */
export function fallBackOnce() {
  try {
    sessionStorage.setItem('guide-fallback', '1');
    location.reload();
  } catch {
    // Storage is blocked, so the address has to carry it. Reloading alone would loop.
    location.replace(`${location.pathname}?static${location.hash}`);
  }
}
