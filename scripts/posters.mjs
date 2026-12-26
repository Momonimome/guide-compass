// npm run posters — photographs the live 3D model for every product picture on the site: the
// scene posters of the still layout, the cards in S5, and the image shown when the page is
// shared. Run it after any change to the model, its materials or its light.
//
//   npm run posters -- s7        only the pictures whose name contains "s7"
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { launchChrome, watchErrors, withSite } from './lib/browser.mjs';

const scene = (id) => ({
  id,
  file: `posters/${id}`,
  width: 1440,
  height: 900,
  widths: [720, 1440],
});

/** Cards are drawn at twice their size on a 1440 px screen, and offered at both sizes. */
const card = (number, name, width, height) => ({
  id: `card-${name}`,
  file: `posters/cards/${number}-${name}`,
  width: width * 2,
  height: height * 2,
  widths: [width, width * 2],
});

const finishes = ['black', 'silver', 'gunmetal'];
const pictures = [
  ...['s1', 's2', 's3', 's6', 's8'].map(scene),
  ...finishes.flatMap((finish) => ['front', 'back'].map((side) => scene(`s7-${finish}-${side}`))),
  card('01', 'dial', 300, 400),
  card('02', 'dot', 260, 340),
  card('03', 'crystal', 340, 440),
  card('04', 'case', 300, 300),
  card('05', 'crown', 260, 380),
  card('06', 'chain', 380, 300),
  card('07', 'engraving', 300, 400),
  { id: 's2', file: 'og', width: 1200, height: 630, widths: [] },
];

const only = process.argv[2] ?? '';
const queue = pictures.filter(({ id, file }) => id.includes(only) || file.includes(only));
const errors = [];

async function draw(browser, url, { id, file, width, height, widths }) {
  const page = await browser.newPage({ viewport: { width, height } });
  watchErrors(page, id, errors);
  await page.goto(`${url}?poster=${id}`);
  await page.waitForSelector('html[data-ready]', { state: 'attached' });
  const picture = sharp(await page.screenshot({ type: 'png' }));
  await page.close();

  const path = `public/${file}`;
  await Promise.all([
    picture.clone().jpeg({ quality: 82, mozjpeg: true }).toFile(`${path}.jpg`),
    ...widths.map((w) =>
      picture.clone().resize(w).avif({ quality: 58, effort: 6 }).toFile(`${path}-${w}.avif`),
    ),
  ]);
  console.log(`${path}.jpg`);
}

await mkdir('public/posters/cards', { recursive: true });
await withSite(async (url) => {
  const browser = await launchChrome();
  try {
    // Three at a time: enough to be quick without swamping the graphics card.
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) await draw(browser, url, next);
    };
    await Promise.all([worker(), worker(), worker()]);
  } finally {
    await browser.close();
  }
});
if (errors.length) {
  console.error(`Errors:\n${errors.join('\n')}`);
  process.exitCode = 1;
}
