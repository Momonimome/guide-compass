import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { fallBackOnce } from './fallback';
import { find, findAll, loadFonts } from './lib/dom';
import { Preloader } from './scenes/s0-preloader';
import { Cursor } from './ui/cursor';

/** Runs the preloader while the 3D loads and compiles, then uncovers the page. */
export async function boot() {
  const root = document.documentElement;
  const calm = root.classList.contains('is-calm');

  history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  gsap.registerPlugin(ScrollTrigger);
  // experience.ts measures the page when it is built, and again whenever the canvas changes size.
  ScrollTrigger.config({ autoRefreshEvents: 'none' });

  const cursor = new Cursor(find('.cursor'));
  const preloader = new Preloader(cursor);
  const lenis = cursor.fine && !calm ? startLenis() : null;
  lenis?.stop();
  root.classList.add('is-loading'); // locks the scroll
  // The page is out of sight behind the preloader, so Tab and screen readers stay out of it too.
  const hidden = findAll('.skip, .toprow, main, footer, .bottomrow');
  for (const el of hidden) el.inert = true;

  const fonts = loadFonts().then(() => preloader.set(0.2));
  const start = async () => {
    const { startExperience } = await import('./experience');
    preloader.set(0.35);
    await fonts;
    return startExperience({
      cursor,
      lenis,
      calm,
      onProgress: (progress) => preloader.set(0.35 + 0.65 * progress),
    });
  };

  try {
    const experience = await start();
    await preloader.done;
    await preloader.exit();
    root.classList.remove('is-loading');
    for (const el of hidden) el.inert = false;
    lenis?.start();
    await experience.begin();
  } catch (error) {
    console.error('The 3D could not run:', error);
    if (!import.meta.env.DEV) fallBackOnce(); // in development, stay with the error
  }
}

/**
 * Smooth scrolling for a mouse or trackpad. Touch scrolls natively, and so does calm mode,
 * where the page must stop when the wheel does.
 */
function startLenis() {
  // Reduced motion has been decided by now (src/head.ts), and ?motion overrides it.
  const lenis = new Lenis({ lerp: 0.09, respectReducedMotion: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}
