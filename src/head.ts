/**
 * Chooses how the page is shown, as classes on <html>. The build inlines this file into the
 * document's head, so the choice is made before first paint and the layout never shifts.
 *
 *   is-motion   the 3D scroll story, plus `is-calm` for visitors who ask for reduced motion
 *   is-static   the same story as plain sections, plus `is-short` where the window is too short
 *   is-poster   the poster tool (src/poster.ts)
 *
 * It must stay free of imports. {{TOO_SHORT}} is filled in at build time.
 *
 * Any of these can be asked for in the address: ?motion, ?calm, ?static, ?poster=<id>.
 */
(() => {
  const root = document.documentElement;
  const asked = new URLSearchParams(location.search);

  /** Set for one load by src/fallback.ts, after the 3D has failed to run. */
  const takeFallback = () => {
    try {
      const failed = sessionStorage.getItem('guide-fallback') !== null;
      sessionStorage.removeItem('guide-fallback');
      return failed;
    } catch {
      return false; // storage is blocked
    }
  };

  const hasWebGL2 = () => {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return gl !== null;
    } catch {
      return false;
    }
  };

  const chooseMode = (): string[] => {
    if (asked.has('poster')) return ['is-poster'];
    if (takeFallback() || asked.has('static')) return ['is-static'];
    if (!hasWebGL2()) return ['is-static'];
    if (asked.has('motion')) return ['is-motion'];
    if (matchMedia('{{TOO_SHORT}}').matches) return ['is-static', 'is-short'];
    const calm = asked.has('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    return calm ? ['is-motion', 'is-calm'] : ['is-motion'];
  };

  const mode = chooseMode();
  root.classList.remove('no-js');
  root.classList.add(...mode);

  // If the page's own script cannot be fetched, nothing would ever clear the preloader. Go
  // back to the plain page. A script that a host or an extension adds, and the page's security
  // policy refuses, must not do that. The event does not bubble, so this listens on the way down.
  addEventListener(
    'error',
    ({ target }) => {
      if (!(target instanceof HTMLScriptElement)) return;
      if (target.type !== 'module' || !target.src.startsWith(location.origin)) return;
      root.classList.remove(...mode);
      root.classList.add('no-js');
    },
    true,
  );
})();
