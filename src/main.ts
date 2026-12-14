import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/static.css';
import './styles/s0-preloader.css';
import './styles/s1-hero.css';
import './styles/s2-open.css';
import './styles/s3-empty.css';
import './styles/s4-dot.css';
import './styles/s5-object.css';
import './styles/s6-time.css';
import './styles/s7-finishes.css';
import './styles/s8-reserve.css';

import { initForm } from './ui/form';
import { reloadAt, takeSpot, SIDEWAYS } from './resume';
import { fallBackOnce } from './fallback';

const root = document.documentElement;

if (root.classList.contains('is-poster')) {
  import('./experience').then((m) => m.poster());
} else if (root.classList.contains('is-motion')) {
  // GSAP, Lenis and the preloader load only for the full experience. The 3D chunk is
  // requested at the same time; boot() awaits the same module and handles any failure.
  import('./experience').catch(() => {});
  // If the chunk itself cannot load (network, a stale page after a redeploy), the black
  // preloader would never clear: fall back to the still layout instead.
  import('./motion').then((m) => m.boot(), () => fallBackOnce());
} else {
  initStatic();
}

/** No WebGL or ?static: plain sections with posters, 0.3s opacity fades only. */
function initStatic() {
  initForm();

  // A phone on its side gets this layout (index.html); upright again, it reloads into motion
  // at the section it was on. Coming the other way, this layout opens at that section.
  const sideways = matchMedia(SIDEWAYS);
  if (root.classList.contains('is-side')) {
    sideways.addEventListener('change', () => {
      if (sideways.matches) return;
      const mid = window.innerHeight / 2;
      const on = Array.from(document.querySelectorAll<HTMLElement>('.scene')).filter((s) => s.getBoundingClientRect().top <= mid).pop();
      reloadAt({ id: on?.dataset.scene ?? 's1', p: 0 });
    });
  }
  const spot = takeSpot();
  if (spot && spot.id !== 's1') {
    const target = document.querySelector<HTMLElement>(`[data-scene="${spot.id}"]`);
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    requestAnimationFrame(() => target?.scrollIntoView({ block: 'start' }));
  }
  const s7 = document.querySelector<HTMLElement>('.s7');
  if (s7) {
    let finish = 'black';
    let side = 'front';
    const sync = () => {
      s7.querySelectorAll<HTMLImageElement>('.s7__poster .poster').forEach((img) => {
        img.hidden = !(img.dataset.finish === finish && img.dataset.side === side);
      });
      s7.querySelectorAll<HTMLElement>('.s7__lines [data-finish]').forEach((l) => (l.hidden = l.dataset.finish !== finish));
    };
    s7.querySelectorAll<HTMLButtonElement>('.s7__pills .pill').forEach((b, _i, all) => b.addEventListener('click', () => {
      finish = b.dataset.finish!;
      all.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      sync();
    }));
    const flip = s7.querySelector<HTMLButtonElement>('.s7__flip')!;
    flip.addEventListener('click', () => {
      side = side === 'front' ? 'back' : 'front';
      flip.classList.toggle('is-on', side === 'back');
      flip.querySelector<HTMLElement>('.s7__flip-front')!.hidden = side === 'back';
      flip.querySelector<HTMLElement>('.s7__flip-back')!.hidden = side === 'front';
      sync();
    });
    s7.querySelectorAll<HTMLButtonElement>('.toggle__opt').forEach((b, _i, all) => b.addEventListener('click', () => {
      all.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      s7.classList.toggle('is-35', b.dataset.size === '35');
    }));
  }

  // Each section fades in (0.3s opacity) as it comes into view. The head script already
  // hid them (.is-fade) before first paint, so nothing restyles the whole page here.
  if (root.classList.contains('is-fade')) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll<HTMLElement>('.scene:not(.s1)').forEach((s) => io.observe(s));
  }
}
