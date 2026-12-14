/** Counter such as 1/8 and eight marks. Each mark scrolls to its scene. */
export class Pager {
  private marks: HTMLButtonElement[];
  private n: HTMLElement;
  private active = -1;

  constructor(root: HTMLElement, go: (id: string) => void) {
    this.marks = Array.from(root.querySelectorAll<HTMLButtonElement>('.pager__mark'));
    this.n = root.querySelector('.pager__n')!;
    this.marks.forEach((m) => m.addEventListener('click', () => go(m.dataset.to!)));
    this.set(0);
  }

  set(i: number) {
    if (i === this.active) return;
    this.active = i;
    this.n.textContent = String(i + 1);
    this.marks.forEach((m, j) => {
      if (j === i) m.setAttribute('aria-current', 'true');
      else m.removeAttribute('aria-current');
    });
  }
}
