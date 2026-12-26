// @vitest-environment happy-dom
import { pathToFileURL } from 'node:url';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { readParts } from '../../build/site-html';

/** The script exactly as the build puts it in the page. */
let script = '';
beforeAll(async () => {
  script = (await readParts(pathToFileURL('./'))).headScript;
});

interface Visitor {
  address?: string;
  webgl?: boolean;
  /** Media queries that match, by a word they contain. */
  matches?: string;
}

function classesFor({ address = '', webgl = true, matches }: Visitor) {
  window.history.replaceState(null, '', `/${address}`);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    webgl ? ({ getExtension: () => null } as unknown as WebGL2RenderingContext) : null,
  );
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) => ({ matches: matches !== undefined && query.includes(matches) }) as MediaQueryList,
  );
  document.documentElement.className = 'no-js';
  new Function(script)();
  return [...document.documentElement.classList].join(' ');
}

beforeEach(() => sessionStorage.clear());

it.each<[string, Visitor, string]>([
  ['the 3D story to most visitors', {}, 'is-motion'],
  ['calm 3D to those who ask for less motion', { matches: 'reduced-motion' }, 'is-motion is-calm'],
  ['the still layout without WebGL', { webgl: false }, 'is-static'],
  ['the still layout in a window too short', { matches: 'landscape' }, 'is-static is-short'],
  ['whatever the address asks for: static', { address: '?static' }, 'is-static'],
  ['whatever the address asks for: calm', { address: '?calm' }, 'is-motion is-calm'],
  ['whatever the address asks for: motion', { address: '?motion', matches: 'motion' }, 'is-motion'],
  ['the poster tool', { address: '?poster=s1' }, 'is-poster'],
  ['no 3D without WebGL, even when asked', { address: '?motion', webgl: false }, 'is-static'],
])('shows %s', (_, visitor, expected) => {
  expect(classesFor(visitor)).toBe(expected);
});

it('shows the still layout once after the 3D has failed, then tries again', () => {
  sessionStorage.setItem('guide-fallback', '1');
  expect(classesFor({})).toBe('is-static');
  expect(classesFor({})).toBe('is-motion');
});

it('goes back to the plain page when its own script cannot be fetched', () => {
  classesFor({});
  const fail = (src: string) => {
    const script = document.head.appendChild(document.createElement('script'));
    script.type = 'module';
    Object.defineProperty(script, 'src', { value: src });
    script.dispatchEvent(new Event('error'));
  };
  fail('https://analytics.test/beacon.js'); // added by a host, and refused by the page's policy
  expect(document.documentElement.className).toBe('is-motion');
  fail(`${location.origin}/assets/main.js`);
  expect(document.documentElement.className).toBe('no-js');
});
