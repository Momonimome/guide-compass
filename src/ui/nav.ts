import gsap from 'gsap';
import { find, findAll } from '../lib/dom';

/**
 * In-page links. Each goes to its scene through `goTo`, which knows about pinned scrolling.
 * Returns the phone menu, for `goTo` to close.
 */
export function initNav(goTo: (hash: string) => void, calm: boolean) {
  const menu = initMenu(calm);
  for (const link of findAll<HTMLAnchorElement>('a[data-nav]')) {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return; // for a new tab or window
      event.preventDefault();
      goTo(link.hash);
    });
  }
  return menu;
}

/**
 * The phone menu: a black circle that grows out of the MENU pill. Escape or the pill closes
 * it, and while it is open the page behind it is out of reach of Tab and screen readers.
 */
function initMenu(calm: boolean) {
  const button = find<HTMLButtonElement>('.toprow__menu');
  const menu = find('.menu');
  const behind = findAll('main, footer');
  const duration = calm ? 0 : 0.9;
  let open = false;

  const circle = (radius: number) => {
    const { left, top, width, height } = button.getBoundingClientRect();
    const x = (left + width / 2).toFixed(1);
    const y = (top + height / 2).toFixed(1);
    return { clipPath: `circle(${radius.toFixed(0)}px at ${x}px ${y}px)` };
  };

  const setOpen = (next: boolean) => {
    open = next;
    button.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('menu-open', open);
    for (const el of behind) el.inert = open;
    gsap.killTweensOf(menu);
  };

  const show = () => {
    setOpen(true);
    menu.hidden = false;
    const radius = Math.hypot(window.innerWidth, window.innerHeight);
    gsap.fromTo(menu, circle(0), { ...circle(radius), duration, ease: 'power3.inOut' });
    find('a', menu).focus({ preventScroll: true });
  };

  const close = () => {
    if (!open) return;
    setOpen(false);
    gsap.to(menu, {
      ...circle(0),
      duration,
      ease: 'power3.inOut',
      onComplete: () => {
        menu.hidden = true;
      },
    });
  };

  const dismiss = () => {
    close();
    button.focus({ preventScroll: true });
  };

  button.addEventListener('click', () => (open ? dismiss() : show()));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) dismiss();
  });
  return { close };
}
