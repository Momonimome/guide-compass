/**
 * Falling back to the still layout when the 3D cannot run. It lasts for one page load only:
 * a session flag (read and cleared by the head script in index.html) instead of a ?static
 * in the address, which used to stick, so one bad moment of the graphics card kept every
 * later reload on the still version.
 */
export function fallBackOnce() {
  try {
    sessionStorage.setItem('guide-fallback', '1');
    location.reload();
  } catch {
    // Storage blocked: the flag cannot be kept, so use the address instead of reloading forever.
    location.replace(location.pathname + '?static' + location.hash);
  }
}
