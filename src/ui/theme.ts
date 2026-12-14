/** grey: the macro dial fills the screen (S3 to the start of S4), so the interface turns ink. */
export type Theme = 'dark' | 'light' | 'red' | 'grey';

let current: Theme = 'dark';
const root = document.documentElement;

/** The fixed interface takes its colour from data-theme. No blend modes. */
export function setTheme(t: Theme) {
  if (t === current) return;
  current = t;
  root.dataset.theme = t;
}

