/**
 * What lies behind the fixed interface: the black page, the bone field, the red of S4, or the
 * grey dial seen so close that it fills the screen. tokens.css gives each its colours.
 */
export type Theme = 'dark' | 'light' | 'red' | 'grey';

const root = document.documentElement;

export function setTheme(theme: Theme) {
  if (root.dataset.theme !== theme) root.dataset.theme = theme;
}
