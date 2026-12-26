import { find, findAll } from '../lib/dom';

/** Eight marks, one for each scene, and a count such as 1/8. A mark scrolls to its scene. */
export class Pager {
  private readonly marks: HTMLButtonElement[];
  private readonly count: HTMLElement;
  private current = -1;

  constructor(root: HTMLElement, goTo: (sceneId: string) => void) {
    this.marks = findAll<HTMLButtonElement>('.pager__mark', root);
    this.count = find('.pager__n', root);
    for (const mark of this.marks) {
      mark.addEventListener('click', () => goTo(mark.dataset.to ?? 's1'));
    }
    this.show(0);
  }

  /** Marks the scene at `index` as the current one. */
  show(index: number) {
    if (index === this.current) return;
    this.marks[this.current]?.removeAttribute('aria-current');
    this.marks[index]?.setAttribute('aria-current', 'true');
    this.count.textContent = String(index + 1);
    this.current = index;
  }
}
