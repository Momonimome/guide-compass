import './styles/notfound.css';
import gsap from 'gsap';
import { find } from './lib/dom';
import { Cursor } from './ui/cursor';
import { initPills } from './ui/pill';

/** The 404 page. The visitor is still the red dot, unless they ask for reduced motion. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cursor = new Cursor(find('.cursor'));
const movePills = initPills(!calm);

if (cursor.fine && !calm) {
  document.documentElement.classList.add('is-motion');
  cursor.appear();
  cursor.start();
  gsap.ticker.add(() => {
    movePills();
    cursor.frame();
  });
}
