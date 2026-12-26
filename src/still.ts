import type { FinishId } from './gl/materials';
import { find, findAll } from './lib/dom';
import { TOO_SHORT } from './lib/viewport';
import { reloadAt, takePlace } from './resume';
import { dragRow } from './ui/drag-row';
import { initFinishControls } from './ui/finish-controls';

/**
 * The still layout: the same story as plain sections, with a picture of the Compass in each.
 * Shown without WebGL, in a window too short for the 3D story, and with ?static. It uses
 * neither GSAP nor three.js.
 */
export function initStill() {
  const scenes = findAll('.scene');
  fadeInOnArrival(scenes);
  dragRow(find('.row'));
  initFinishes(find('.s7'));
  returnToPlace(scenes);
  if (document.documentElement.classList.contains('is-short')) reloadWhenTaller(scenes);
}

function fadeInOnArrival(scenes: HTMLElement[]) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('is-in');
        observer.unobserve(target);
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  for (const scene of scenes) observer.observe(scene);
}

/** The finish and flip buttons switch between pictures; the size button scales them. */
function initFinishes(section: HTMLElement) {
  const pictures = findAll('.s7__poster [data-finish]', section);
  let finish: FinishId = 'black';
  let side = 'front';
  const show = () => {
    for (const picture of pictures) {
      picture.hidden = picture.dataset.finish !== finish || picture.dataset.side !== side;
    }
    return true;
  };
  initFinishControls(section, {
    onFinish(id) {
      finish = id;
      return show();
    },
    onFlip(back) {
      side = back ? 'back' : 'front';
      return show();
    },
    onSize(mm) {
      section.classList.toggle('is-35', mm === 35);
      return true;
    },
  });
}

/** Opens at the scene the visitor was on before the page changed layout. */
function returnToPlace(scenes: HTMLElement[]) {
  const place = takePlace();
  const scene = scenes.find((el) => el.dataset.scene === place?.id);
  if (!scene || scene === scenes[0]) return;
  history.scrollRestoration = 'manual';
  requestAnimationFrame(() => scene.scrollIntoView());
}

/** A phone turned upright, or a window made taller, gets the 3D story back at the same scene. */
function reloadWhenTaller(scenes: HTMLElement[]) {
  matchMedia(TOO_SHORT).addEventListener('change', ({ matches }) => {
    if (matches) return;
    const middle = window.innerHeight / 2;
    const current = scenes.findLast((scene) => scene.getBoundingClientRect().top <= middle);
    reloadAt({ id: current?.dataset.scene ?? 's1', progress: 0 });
  });
}
