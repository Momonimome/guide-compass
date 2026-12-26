import type { FinishId } from '../gl/materials';
import { find, findAll, press } from '../lib/dom';

/** What S7's controls ask for. Each answers false to refuse, and the controls then stay put. */
interface Handlers {
  onFinish(id: FinishId): boolean;
  onFlip(back: boolean): boolean;
  onSize(mm: 35 | 40): boolean;
}

/**
 * S7's buttons: finish, flip and size. The 3D scene and the still layout both use them.
 * `showFront` turns a flipped Compass around again, as the button does.
 */
export function initFinishControls(section: HTMLElement, handlers: Handlers) {
  const finishes = findAll<HTMLButtonElement>('.s7__pills .pill', section);
  const lines = findAll('.s7__lines [data-finish]', section);
  const sizes = findAll<HTMLButtonElement>('.toggle__opt', section);
  const flip = find<HTMLButtonElement>('.s7__flip', section);
  const flipLabel = find('.pill__label', flip);
  const isPressed = (button: HTMLElement) => button.getAttribute('aria-pressed') === 'true';

  for (const button of finishes) {
    button.addEventListener('click', () => {
      const id = button.dataset.finish as FinishId;
      if (isPressed(button) || !handlers.onFinish(id)) return;
      press(button, finishes);
      for (const line of lines) line.hidden = line.dataset.finish !== id;
    });
  }

  for (const button of sizes) {
    button.addEventListener('click', () => {
      const mm = button.dataset.size === '35' ? 35 : 40;
      if (!isPressed(button) && handlers.onSize(mm)) press(button, sizes);
    });
  }

  let back = false;
  const turn = (toBack: boolean) => {
    if (toBack === back || !handlers.onFlip(toBack)) return;
    back = toBack;
    flip.classList.toggle('is-on', back);
    flipLabel.textContent = back ? 'FRONT' : 'FLIP';
  };
  flip.addEventListener('click', () => turn(!back));
  return { showFront: () => turn(false) };
}
