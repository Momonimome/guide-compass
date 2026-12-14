import gsap from 'gsap';

/**
 * Anchor links scroll smoothly to their scene; the phone menu opens as a black
 * circle growing from the MENU pill. Escape or the same pill closes it.
 */
export function initNav(go: (hash: string) => void) {
  const calm = document.documentElement.classList.contains('is-calm');
  const wipe = calm ? 0 : 0.9;
  document.querySelectorAll<HTMLAnchorElement>('a[data-nav]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const hash = a.getAttribute('href');
      if (!hash || !hash.startsWith('#')) return;
      e.preventDefault();
      closeMenu(false);
      go(hash);
    });
  });

  const btn = document.querySelector<HTMLButtonElement>('.toprow__menu');
  const menu = document.getElementById('menu');
  if (!btn || !menu) return;
  let open = false;

  const at = () => {
    const r = btn.getBoundingClientRect();
    return `${(r.left + r.width / 2).toFixed(1)}px ${(r.top + r.height / 2).toFixed(1)}px`;
  };

  // While the menu is open, the page behind it is out of reach (Tab, screen readers).
  const behind = (on: boolean) => document.querySelectorAll<HTMLElement>('main, footer').forEach((e) => (e.inert = on));

  function openMenu() {
    if (open) return;
    open = true;
    gsap.killTweensOf(menu!);
    behind(true);
    const o = at();
    menu!.hidden = false;
    btn!.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('menu-open');
    const r = Math.hypot(window.innerWidth, window.innerHeight);
    gsap.fromTo(menu, { clipPath: `circle(0px at ${o})` }, {
      clipPath: `circle(${r.toFixed(0)}px at ${o})`, duration: wipe, ease: 'power3.inOut',
    });
    menu!.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  }

  function closeMenu(focusBtn = true) {
    if (!open) return;
    open = false;
    gsap.killTweensOf(menu!);
    behind(false);
    btn!.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('menu-open');
    gsap.to(menu, {
      clipPath: `circle(0px at ${at()})`, duration: wipe, ease: 'power3.inOut',
      onComplete: () => { if (!open) menu!.hidden = true; },
    });
    if (focusBtn) btn!.focus({ preventScroll: true });
  }

  btn.addEventListener('click', () => (open ? closeMenu() : openMenu()));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) closeMenu();
  });
}
