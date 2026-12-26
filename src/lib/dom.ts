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
