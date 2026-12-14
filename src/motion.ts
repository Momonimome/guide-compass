import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Cursor } from './ui/cursor';
import { Preloader } from './scenes/s0-preloader';
import { fallBackOnce } from './fallback';

const root = document.documentElement;

/** Full experience. The 3D chunk (three + scenes) is requested at startup and awaited during the preloader. */
export async function boot() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const cursor = new Cursor(document.querySelector<HTMLElement>('.cursor')!);
  const pre = new Preloader(cursor);

  // Lenis (lerp 0.09) on pointer devices, native scrolling on touch and in calm mode
  // (no glide after the wheel stops). Lenis drives ScrollTrigger from the GSAP ticker.
  let lenis: Lenis | null = null;
  if (cursor.fine && !root.classList.contains('is-calm')) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, anchors: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis!.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  root.style.overflow = 'hidden'; // page scroll is locked until the preloader ends

  const fonts = document.fonts.ready.then(() => pre.set(0.2));
  let xp: Awaited<ReturnType<typeof import('./experience')['start']>> = null;
  try {
    const mod = await import('./experience');
    pre.set(0.3);
    await fonts;
    xp = await mod.start({ cursor, lenis, progress: (p) => pre.set(0.3 + p * 0.7) });
  } catch {
    xp = null;
  }
  if (!xp) {
    // No WebGL after all: the poster layout, quietly, for this page load only.
    fallBackOnce();
    return;
  }

  await pre.done;
  await pre.exit();
  root.style.overflow = '';
  if (xp.resumeY > 0) {
    if (lenis) lenis.scrollTo(xp.resumeY, { immediate: true, force: true });
    else window.scrollTo({ top: xp.resumeY, behavior: 'instant' });
  }
  lenis?.start();
  await xp.playIntro();
}

