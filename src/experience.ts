import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';
import { Stage, basePose, type Pose, type Shot } from './gl/stage';
import type { Cursor } from './ui/cursor';
import { initPills } from './ui/pill';
import { Pager } from './ui/pager';
import { initNav } from './ui/nav';
import { setTheme } from './ui/theme';
import type { Ctx, Scene } from './scenes/types';
import * as P from './scenes/poses';
import { setupHero, heroDrop, introOffsets } from './scenes/s1-hero';
import { setupOpen } from './scenes/s2-open';
import { setupEmpty } from './scenes/s3-empty';
import { setupDot } from './scenes/s4-dot';
import { setupObject, resizeObject } from './scenes/s5-object';
import { setupTime, fitWords } from './scenes/s6-time';
import { setupFinishes } from './scenes/s7-finishes';
import { setupReserve } from './scenes/s8-reserve';
import { fallBackOnce } from './fallback';
import { reloadAt, takeSpot, SIDEWAYS } from './resume';

/*
 * The 3D chunk: three.js, the Compass, and every scroll scene. Loaded during the preloader.
 * One director, one renderer, one canvas.
 */

const logoFiles = import.meta.glob('/brand/guide-logo.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const logoSvg = Object.values(logoFiles)[0] ?? null;

const raf = () => new Promise<number>((r) => requestAnimationFrame(r));
const isPhone = () => window.innerWidth < 640;

function makeCtx(stage: Stage, cursor: Cursor, lenis: Lenis | null): Ctx {
  const ctx: Ctx = {
    stage, cursor, lenis,
    phone: isPhone(),
    calm: stage.calm,
    // The canvas's CSS box (100vw x 100vh), the same space the 100vh scenes are laid out in.
    vw: stage.size.w,
    vh: stage.size.h,
    len: (u: number) => (u / 100) * ctx.vh * (ctx.phone ? 0.7 : 1),
  };
  return ctx;
}

/** Card images for S5, captured once from the live model at the shipped images' size (sharp on 2x screens). */
async function captureCards(stage: Stage, progress: (p: number) => void) {
  const shots = Array.from(document.querySelectorAll<HTMLElement>('[data-shot]'));
  for (let i = 0; i < shots.length; i++) {
    const fig = shots[i];
    const img = fig.querySelector('img')!;
    const w = Number(img.getAttribute('width')) || img.width;
    const h = Number(img.getAttribute('height')) || img.height;
    const blob = await stage.capture(fig.dataset.shot as Shot, w, h);
    if (blob) {
      img.loading = 'eager';
      img.src = URL.createObjectURL(blob);
    }
    progress((i + 1) / shots.length);
    await raf();
  }
}

export async function start(opts: { cursor: Cursor; lenis: Lenis | null; progress: (p: number) => void }) {
  const { cursor, lenis, progress } = opts;
  const canvas = document.querySelector<HTMLCanvasElement>('canvas.stage')!;
  let stage: Stage;
  try {
    stage = await Stage.create(canvas, logoSvg);
  } catch {
    return null;
  }
  // The graphics card dropped the 3D (driver reset, sleep, too many contexts). Give it a few
  // seconds to come back and restart in motion; only if it does not, fall back once.
  stage.onLost = () => {
    const wait = window.setTimeout(fallBackOnce, 4000);
    canvas.addEventListener('webglcontextrestored', () => { clearTimeout(wait); location.reload(); }, { once: true });
  };
  progress(0.15);

  const ctx = makeCtx(stage, cursor, lenis);
  Object.assign(stage.pose, P.hero(ctx), { drop: heroDrop(ctx) });
  await stage.compile();
  progress(0.4);
  await captureCards(stage, (p) => progress(0.4 + p * 0.4));

  // Scenes
  fitWords();
  const hero = setupHero(ctx);
  const scenes: Scene[] = [
    hero, setupOpen(ctx), setupEmpty(ctx), setupDot(ctx), setupObject(ctx), setupTime(ctx), setupFinishes(ctx), setupReserve(ctx),
  ];
  ScrollTrigger.refresh();

  // Back from a reload the site made itself (rotation): the same place in the same scene.
  const spot = takeSpot();
  const back = spot ? scenes.find((s) => s.id === spot.id) : undefined;
  const resumeY = back && back !== hero ? back.st.start + Math.min(1, Math.max(0, spot!.p)) * (back.st.end - back.st.start) : 0;

  // Interface. Calm: the pills stay put (no pull toward the pointer).
  const magnet = initPills(cursor.fine && !ctx.calm);
  const go = (y: number, target?: HTMLElement) => {
    if (lenis) lenis.scrollTo(y, { duration: 1.4 + Math.min(2, Math.abs(y - lenis.scroll) / 6000), easing: (t) => 1 - Math.pow(1 - t, 4) });
    // Calm: jump straight there instead of flying through every scene on the way.
    else window.scrollTo({ top: y, behavior: ctx.calm ? 'instant' : 'smooth' });
    target?.focus({ preventScroll: true });
  };
  const byId = (id: string) => scenes.find((s) => s.id === id)!;
  const pager = new Pager(document.querySelector<HTMLElement>('.pager')!, (id) => go(byId(id).start() + 2, byId(id).el));
  const anchors: Record<string, string> = { '#top': 's1', '#object': 's5', '#time': 's6', '#finishes': 's7', '#reserve': 's8' };
  initNav((hash) => {
    const s = byId(anchors[hash] ?? 's1');
    go(s.id === 's1' ? 0 : s.start() + 2, s.el);
  });
  scenes.forEach((s) => s.el.setAttribute('tabindex', '-1'));

  // Touch: in S1 and S7 a horizontal drag on the Compass turns it by up to 25 degrees, then springs back.
  let drag: { id: number; x: number } | null = null;
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || !stage.isEnabled) return;
    if (!['s1', 's7'].includes(active.id)) return;
    const c = stage.caseScreen();
    if (Math.hypot(e.clientX - c.x, e.clientY - c.y) > c.r * 1.3) return;
    drag = { id: e.pointerId, x: e.clientX };
    gsap.killTweensOf(stage.extra, 'drag');
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const lim = (25 * Math.PI) / 180;
    stage.extra.drag = Math.max(-lim, Math.min(lim, ((e.clientX - drag.x) / ctx.vw) * Math.PI));
  }, { passive: true });
  const release = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    gsap.to(stage.extra, { drag: 0, duration: 1.1, ease: 'elastic.out(1, 0.45)' });
  };
  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });

  // Director: one frame loop for scroll state, 3D pose, theme, cursor and interface.
  const pose: Pose = basePose();
  let active: Scene = hero;
  const tick = () => {
    const now = performance.now();
    active = hero;
    let ap = hero.progress();
    for (let i = 1; i < scenes.length; i++) {
      const p = scenes[i].progress();
      if (p > 0) { active = scenes[i]; ap = p; }
    }
    if (active.pose) {
      active.pose(ap, pose);
      // A visitor who scrolls on during the drop-in keeps its remaining swing and twist
      // (S1 applies them itself); they fade to nothing by the end of the intro.
      if (active !== hero) {
        const i = introOffsets(ctx);
        pose.drop += i.drop;
        pose.swing += i.swing;
        pose.yaw += i.twist;
      }
      Object.assign(stage.pose, pose);
    }
    stage.setEnabled(active.canvas ? active.canvas(ap) : false);
    setTheme(active.theme(ap));
    // The 3D frame first, so interface that follows the object (orbit text, ruler) reads
    // this frame's projection, not last frame's.
    stage.frame(now);
    for (const s of scenes) {
      if (!s.update) continue;
      const p = s.progress();
      if (s.id === 's5' && !(s.st.isActive || (p > 0 && p < 1))) continue;
      s.update(p);
    }
    const y = lenis ? lenis.scroll : window.scrollY;
    let idx = 0;
    scenes.forEach((s, i) => { if (s.start() <= y + ctx.vh * 0.5) idx = i; });
    pager.set(idx);
    magnet();
    cursor.frame();
  };
  gsap.ticker.add(tick);
  (window as unknown as { __guide: unknown }).__guide = { lenis, scenes: scenes.map((s) => ({ id: s.id, start: () => s.st.start, end: () => s.st.end, progress: () => s.progress() })) };

  // Resize and rotation: debounce 150ms, rebuild the ScrollTriggers, refit the full-width words.
  // Crossing the phone breakpoint, or turning a phone on its side, reloads into the right
  // layout at the same place.
  let timer = 0;
  const phoneAtStart = ctx.phone;
  const sideways = matchMedia(SIDEWAYS);
  const forced = /[?&]motion/.test(location.search);
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (isPhone() !== phoneAtStart || (sideways.matches && !forced)) {
        reloadAt({ id: active.id, p: active.st.progress });
        return;
      }
      // Phone toolbars and on-screen keyboards resize the window but not the 100vh canvas:
      // nothing to redo for those.
      if (canvas.clientWidth === stage.size.w && canvas.clientHeight === stage.size.h) return;
      stage.resize();
      ctx.vw = stage.size.w;
      ctx.vh = stage.size.h;
      fitWords();
      resizeObject();
      ScrollTrigger.refresh();
    }, 150);
  });

  // First frame drawn.
  tick();
  await raf();
  progress(1);
  return { playIntro: () => hero.playIntro(resumeY > 0), resumeY };
}

/** Poster capture: ?poster=<id> renders one end frame and sets window.__posterReady. */
export async function poster() {
  const q = new URLSearchParams(location.search);
  const id = q.get('poster') ?? 's2';
  const canvas = document.querySelector<HTMLCanvasElement>('canvas.stage')!;
  const stage = await Stage.create(canvas, logoSvg);
  const v = { vw: window.innerWidth, vh: window.innerHeight, phone: isPhone() };
  const p = stage.pose;
  stage.renderer.setClearColor(0x050505, 1);
  if (id.startsWith('card-')) {
    stage.renderer.setClearColor(0x0b0b0c, 1);
    const blob = await stage.capture(id.slice(5) as Shot, v.vw, v.vh, 'image/png');
    const img = document.createElement('img');
    img.className = 'poster-out';
    img.src = URL.createObjectURL(blob!);
    await img.decode();
    Object.assign(img.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', zIndex: '999' });
    document.body.appendChild(img);
  } else {
    const [scene, finish, side] = id.split('-');
    switch (scene) {
      case 's1': Object.assign(p, P.hero(v)); p.sway = 0; break;
      case 's2': case 'og': Object.assign(p, P.s2End(v)); break;
      case 's3': P.s3(v, 1, p); break;
      case 's6': P.s6(v, 1, p); break;
      case 's7': Object.assign(p, P.s7(v)); p.sway = 0; break;
      case 's8': Object.assign(p, P.s8(v)); p.sway = 0; break;
    }
    p.parallax = 0;
    if (finish) stage.setFinish(finish as 'black' | 'silver' | 'gunmetal');
    if (side === 'back') stage.extra.flip = Math.PI;
    await stage.compile();
    stage.invalidate();
    stage.frame(performance.now());
  }
  await raf();
  (window as unknown as { __posterReady: boolean }).__posterReady = true;
}
