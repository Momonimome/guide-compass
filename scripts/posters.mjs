// npm run posters — renders each scene's end frame from the live 3D model into public/posters/,
// the S5 card images into public/posters/cards/ and the share image public/og.jpg.
// Needs a running server: `npm run dev` (default http://localhost:5173) or pass a URL.
// An optional second argument limits the run to ids containing that text, e.g. "card".
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = (process.argv[2] || 'http://localhost:5173/').replace(/\/?$/, '/');
const ONLY = process.argv[3] || '';
fs.mkdirSync('public/posters/cards', { recursive: true });

const jobs = [
  ...['s1', 's2', 's3', 's6', 's8'].map((id) => ({ id, w: 1440, h: 900, out: `public/posters/${id}.jpg` })),
  ...['black', 'silver', 'gunmetal'].flatMap((f) =>
    ['front', 'back'].map((side) => ({ id: `s7-${f}-${side}`, w: 1440, h: 900, out: `public/posters/s7-${f}-${side}.jpg` }))),
  { id: 'og', w: 1200, h: 630, out: 'public/og.jpg' },
  // Cards at twice their size at 1440 wide.
  { id: 'card-dial', w: 600, h: 800, out: 'public/posters/cards/01-dial.jpg' },
  { id: 'card-dot', w: 520, h: 680, out: 'public/posters/cards/02-dot.jpg' },
  { id: 'card-crystal', w: 680, h: 880, out: 'public/posters/cards/03-crystal.jpg' },
  { id: 'card-case', w: 600, h: 600, out: 'public/posters/cards/04-case.jpg' },
  { id: 'card-crown', w: 520, h: 760, out: 'public/posters/cards/05-crown.jpg' },
  { id: 'card-chain', w: 760, h: 600, out: 'public/posters/cards/06-chain.jpg' },
  { id: 'card-engraving', w: 600, h: 800, out: 'public/posters/cards/07-engraving.jpg' },
].filter((j) => !ONLY || j.id.includes(ONLY));

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const errors = [];
for (const j of jobs) {
  const page = await browser.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  page.on('pageerror', (e) => errors.push(`${j.id}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${j.id}: ${m.text()}`); });
  await page.goto(`${BASE}?poster=${j.id}`);
  await page.waitForFunction(() => window.__posterReady === true, null, { timeout: 180000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: j.out, type: 'jpeg', quality: j.id.startsWith('card') ? 84 : 80 });
  await page.close();
  console.log('wrote', j.out);
}
await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
