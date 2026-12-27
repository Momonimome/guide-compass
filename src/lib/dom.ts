/** Finds an element the page cannot work without. Fails loudly, naming what is missing. */
export function find<E extends HTMLElement | SVGElement = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): E {
  const el = root.querySelector<E>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

export function findAll<E extends HTMLElement | SVGElement = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): E[] {
  return Array.from(root.querySelectorAll<E>(selector));
}

/** Marks one button of a group as pressed. */
export function press(pressed: HTMLElement, group: HTMLElement[]) {
  for (const button of group) button.setAttribute('aria-pressed', String(button === pressed));
}

/**
 * Loads every font of the page. `document.fonts.ready` is not enough: until the page has been
 * laid out nothing has asked for a font, and it reports that all is ready. The lid would then
 * be engraved, and TIME measured, in the browser's own font.
 */
export const loadFonts = () =>
  Promise.allSettled(Array.from(document.fonts, (font) => font.load()));
