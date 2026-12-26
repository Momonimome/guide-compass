import './styles/main.css';
import { WAITLIST_ENDPOINT } from './config';
import { fallBackOnce } from './fallback';
import { initForm } from './ui/form';

/** Starts whichever version src/head.ts has chosen. Each loads only the code it needs. */
const mode = document.documentElement.classList;

initForm(WAITLIST_ENDPOINT);

if (mode.contains('is-poster')) {
  void import('./poster').then(({ drawPoster }) => drawPoster());
} else if (mode.contains('is-motion')) {
  // Both chunks are asked for at once. boot() awaits the 3D one and handles its failure.
  import('./experience').catch(() => {});
  // Without this chunk (a dropped connection, or a page left open across a deploy) the
  // preloader would never clear.
  import('./boot').then(({ boot }) => boot(), fallBackOnce);
} else {
  void import('./still').then(({ initStill }) => initStill());
}
