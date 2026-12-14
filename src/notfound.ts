import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/s8-reserve.css';
import gsap from 'gsap';
import { Cursor } from './ui/cursor';
import { initPills } from './ui/pill';

// 404: black, NO NORTH HERE., one pill back to the Compass. The cursor is still the dot.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const magnet = initPills(!reduced);
if (!reduced) {
  document.documentElement.classList.add('is-motion');
  const cursor = new Cursor(document.querySelector<HTMLElement>('.cursor')!);
  if (cursor.fine) {
    cursor.free = true;
    cursor.appear();
    document.documentElement.classList.add('has-cursor');
  }
  gsap.ticker.add(() => { magnet(); cursor.frame(); });
}
