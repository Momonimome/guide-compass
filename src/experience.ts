import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';
import guideLogo from '../brand/guide-logo.svg?raw';
import { Director } from './director';
import { fallBackOnce } from './fallback';
import { Stage } from './gl/stage';
import { find } from './lib/dom';
import { nextFrame } from './lib/frame';
import { isPhone, TOO_SHORT } from './lib/viewport';
import { keepPlace, type Place, reloadAt, takePlace } from './resume';
import { heroScene } from './scenes/s1-hero';
import { openScene } from './scenes/s2-open';
import { emptyScene } from './scenes/s3-empty';
import { dotScene } from './scenes/s4-dot';
import { objectScene } from './scenes/s5-object';
import { timeScene } from './scenes/s6-time';
import { finishesScene } from './scenes/s7-finishes';
import { reserveScene } from './scenes/s8-reserve';
import { Seal } from './scenes/seal';
import type { ProductSize, Scene, SceneContext } from './scenes/types';
import type { Cursor } from './ui/cursor';
import { initNav } from './ui/nav';
import { Pager } from './ui/pager';
import { initPills } from './ui/pill';
import { initTouchTurn } from './ui/touch-turn';

/*
 * The 3D chunk: three.js, the Compass and every scene. This module puts them together;
 * director.ts runs them.
 */

/** How long a lost graphics context has to come back before the still layout takes over. */
const CONTEXT_WAIT_MS = 4000;
const RESIZE_WAIT_MS = 150;

/** Where the page's anchors lead. */
const ANCHORS: Readonly<Record<string, string>> = {
  '#top': 's1',
  '#object': 's5',
  '#time': 's6',
  '#finishes': 's7',
  '#reserve': 's8',
};

interface Options {
  cursor: Cursor;
  lenis: Lenis | null;
  calm: boolean;
  onProgress(progress: number): void;
}

/** Builds everything behind the preloader. `begin` plays the opening once it has cleared. */
export async function startExperience({ cursor, lenis, calm, onProgress }: Options) {
  const stage = await Stage.create(find<HTMLCanvasElement>('canvas.stage'), guideLogo, calm);
  onProgress(0.3);

  const ctx = createContext(stage, cursor, lenis, calm);
  const size: ProductSize = { scale: 1, mm: 40 };
  const seal = new Seal(stage, ctx.phone);
  const hero = heroScene(ctx);
  // In page order: each scene's scroll range depends on the pinned ones before it. Built without
  // a pause, because ScrollTrigger would measure the whole page again in every one.
  const scenes: Scene[] = [
    hero,
    openScene(ctx),
    emptyScene(ctx, seal),
    dotScene(ctx, seal),
    objectScene(ctx),
    timeScene(ctx),
    finishesScene(ctx, size),
    reserveScene(ctx, size),
  ];
  ScrollTrigger.refresh();
  onProgress(0.6);

  const sceneById = (id: string) => scenes.find((scene) => scene.id === id) ?? hero;
  const goTo = (scene: Scene) => {
    menu.close();
    // Two pixels in, so the scene has begun and the interface already shows its colours.
    travel(ctx, scene === hero ? 0 : scene.landing() + 2);
    scene.el.focus({ preventScroll: true });
  };
  for (const scene of scenes) scene.el.tabIndex = -1;
  const menu = initNav((hash) => goTo(sceneById(ANCHORS[hash] ?? 's1')), calm);
  const pager = new Pager(find('.pager'), (id) => goTo(sceneById(id)));
  const movePills = initPills(cursor.fine && !calm);

  const director = new Director(ctx, hero, scenes, pager, movePills);
  initTouchTurn(stage, () => ['s1', 's7'].includes(director.place.id));
  stage.onLost = () => recoverContext(stage.canvas, director);
  watchSize(ctx, scenes, director);

  hero.pose?.(0, stage.pose);
  await stage.compile();
  onProgress(0.9);
  director.frame();
  gsap.ticker.add(director.frame);
  await nextFrame();
  onProgress(1);

  if (new URLSearchParams(location.search).has('inspect')) {
    // For the browser tests and the screenshot tool, which scroll to exact points of a scene.
    Object.assign(window, { guide: { ctx, scenes, director } });
  }

  return {
    /**
     * Plays the opening. Visitors whose page has reloaded return to where they were, and an
     * address such as /#reserve opens at its scene.
     */
    async begin() {
      const place = takePlace();
      const scene = sceneById(place?.id ?? ANCHORS[location.hash] ?? 's1');
      if (place) director.returnTo(place);
      else ctx.jumpTo(scene === hero ? 0 : scene.landing() + 2);
      await hero.playIntro(scene !== hero);
    },
  };
}

function createContext(
  stage: Stage,
  cursor: Cursor,
  lenis: Lenis | null,
  calm: boolean,
): SceneContext {
  const phone = isPhone();
  return {
    stage,
    cursor,
    lenis,
    calm,
    phone,
    vw: stage.size.width,
    vh: stage.size.height,
    scroll: 0,
    scrollLength(vhUnits) {
      return (vhUnits / 100) * this.vh * (phone ? 0.7 : 1);
    },
    jumpTo(y) {
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo({ top: y, behavior: 'instant' });
    },
  };
}

/** Scrolls to a place far down the page; the further it is, the longer it takes. */
function travel({ lenis, calm }: SceneContext, y: number) {
  if (lenis) {
    const duration = 1.4 + Math.min(2, Math.abs(y - lenis.scroll) / 6000);
    lenis.scrollTo(y, { duration, easing: (t) => 1 - (1 - t) ** 4 });
  } else {
    // Calm: straight there, instead of flying through every scene on the way.
    window.scrollTo({ top: y, behavior: calm ? 'instant' : 'smooth' });
  }
}

/**
 * The graphics card has dropped the 3D: a driver reset, sleep, or too many open tabs. It
 * usually comes back within seconds, and the page restarts where it was. If not, the still
 * layout takes over. Browsers do not restore a page in the background, so that does not count
 * as waiting.
 */
function recoverContext(canvas: HTMLCanvasElement, at: { readonly place: Place }) {
  let giveUp = 0;
  const wait = () => {
    clearTimeout(giveUp);
    if (document.hidden) return;
    giveUp = window.setTimeout(() => {
      keepPlace(at.place);
      fallBackOnce();
    }, CONTEXT_WAIT_MS);
  };
  wait();
  document.addEventListener('visibilitychange', wait);
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(giveUp);
    reloadAt(at.place);
  });
}

/**
 * Refits everything after a resize, with the visitor at the same place in the story. A window
 * that has crossed the phone breakpoint, or become too short, needs a different layout, and
 * there the page reloads.
 */
function watchSize(ctx: SceneContext, scenes: readonly Scene[], director: Director) {
  const { stage } = ctx;
  const tooShort = matchMedia(TOO_SHORT);
  const touch = matchMedia('(pointer: coarse)');
  const keepMotion = new URLSearchParams(location.search).has('motion');

  const refit = () => {
    // On some phones the keyboard makes the window shorter. It fits again when that closes.
    const isTyping = touch.matches && document.activeElement instanceof HTMLInputElement;
    if (isTyping && window.innerWidth === ctx.vw) return;

    if (isPhone() !== ctx.phone || (tooShort.matches && !keepMotion)) {
      reloadAt(director.place);
      return;
    }
    // A phone's toolbar resizes the window but not the canvas.
    if (stage.fits) return;

    // The scenes' lengths follow the window's height, so this place will be somewhere else.
    const { place } = director;
    const inFooter = Math.max(0, window.scrollY - (scenes.at(-1)?.trigger.end ?? 0));

    stage.resize();
    ctx.vw = stage.size.width;
    ctx.vh = stage.size.height;
    for (const scene of scenes) scene.resize?.();
    ScrollTrigger.refresh();
    ctx.lenis?.resize();
    director.returnTo(place, inFooter);
  };

  let timer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(refit, RESIZE_WAIT_MS);
  });
}
