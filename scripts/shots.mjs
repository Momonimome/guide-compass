// npm run shots — photographs every scene on its way past, and lays the pictures out as one
// contact sheet per screen size in shots/.
//
//   npm run shots -- --size 1440x900 --scenes s1,s7 --at 0,50,100 --full --calm
//
// --full keeps every picture as well, at full size. --built photographs the site already in
// dist/, without building it again.
import { mkdir } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { launchChrome, watchErrors, withSite } from './lib/browser.mjs';

const { values: options } = parseArgs({
  options: {
    size: { type: 'string', multiple: true, default: ['1440x900', '390x844'] },
    scenes: { type: 'string' },
    at: { type: 'string', default: '0,25,50,75,100' },
    full: { type: 'boolean', default: false },
    calm: { type: 'boolean', default: false },
    built: { type: 'boolean', default: false },
  },
});
const points = options.at.split(',').map(Number);
const wanted = options.scenes?.split(',') ?? ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];
const suffix = options.calm ? '-calm' : '';
const errors = [];

async function openSite(browser, url, size) {
  const [width, height] = size.split('x').map(Number);
  const phone = width < 640;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: options.calm ? 'reduce' : 'no-preference',
  });
  watchErrors(page, size, errors);
  await page.goto(`${url}?inspect`);
  await page.waitForFunction(() => window.guide && !document.querySelector('.is-loading'));
  if (!phone) await page.mouse.move(width * 0.62, height * 0.46);
  await page.waitForTimeout(options.calm ? 1500 : 5200); // the drop-in
  return page;
}

/** Scrolls to a share of a scene and waits for the smoothed timelines to catch up. */
async function goTo(page, id, percent) {
  await page.evaluate(
    async ([sceneId, share]) => {
      const { ctx, scenes } = window.guide;
      const scene = scenes.find((s) => s.id === sceneId);
      const { start, end } = scene.trigger;
      ctx.jumpTo(start + (end - start) * share);
      const settled = () => Math.abs(scene.progress() - scene.trigger.progress) < 0.001;
      const giveUpAt = performance.now() + 4000;
      do await new Promise(requestAnimationFrame);
      while (!settled() && performance.now() < giveUpAt);
    },
    [id, percent / 100],
  );
  await page.waitForTimeout(450); // the interface's own transitions
}

/** Photographs a list of scenes on one page: a row of pictures for each. */
async function photograph(browser, url, size, ids) {
  const page = await openSite(browser, url, size);
  const rows = [];
  for (const id of ids) {
    const row = [];
    for (const at of points) {
      await goTo(page, id, at);
      const picture = await page.screenshot({ type: 'jpeg', quality: 88 });
      if (options.full) await sharp(picture).toFile(`shots/${size}-${id}-${at}${suffix}.jpg`);
      row.push(picture);
    }
    rows.push(row);
  }
  await page.close();
  return rows;
}

/** Each size is shared between two pages, which work at the same time. */
async function photographSize(browser, url, size) {
  const half = Math.ceil(wanted.length / 2);
  const parts = [wanted.slice(0, half), wanted.slice(half)].filter((ids) => ids.length);
  const rows = await Promise.all(parts.map((ids) => photograph(browser, url, size, ids)));
  await layOut(rows.flat(), size);
}

async function layOut(rows, size) {
  const [width, height] = size.split('x').map(Number);
  const w = width < 640 ? 230 : 460;
  const h = Math.round((w * height) / width);
  const gap = 6;
  const tiles = rows.flatMap((row, y) =>
    row.map(async (picture, x) => ({
      input: await sharp(picture).resize(w, h).toBuffer(),
      left: gap + x * (w + gap),
      top: gap + y * (h + gap),
    })),
  );
  const file = `shots/sheet-${size}${suffix}.jpg`;
  await sharp({
    create: {
      width: gap + points.length * (w + gap),
      height: gap + rows.length * (h + gap),
      channels: 3,
      background: '#444',
    },
  })
    .composite(await Promise.all(tiles))
    .jpeg({ quality: 82 })
    .toFile(file);
  console.log(file);
}

await mkdir('shots', { recursive: true });
await withSite(
  async (url) => {
    const browser = await launchChrome();
    try {
      await Promise.all(options.size.map((size) => photographSize(browser, url, size)));
    } finally {
      await browser.close();
    }
  },
  { fresh: !options.built },
);
console.log(errors.length ? `Errors:\n${errors.join('\n')}` : 'No errors in the console.');
process.exitCode = errors.length ? 1 : 0;
