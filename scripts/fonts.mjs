// npm run fonts — cuts the four fonts down to the characters the site can need, and writes them
// to public/fonts/. Run it after updating a @fontsource package.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import subsetFont from 'subset-font';

// Everything on an English keyboard, plus the typographic marks used in the copy.
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const characters = `${ascii}\u00a0©·–—‘’“”…`;

const fonts = [
  { name: 'anton', file: '@fontsource/anton/files/anton-latin-400-normal.woff2' },
  {
    name: 'outfit',
    file: '@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2',
    variationAxes: { wght: { min: 400, max: 500, default: 400 } }, // the two weights in use
  },
  {
    name: 'instrument-serif',
    file: '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2',
  },
  {
    name: 'instrument-serif-italic',
    file: '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2',
  },
];

await mkdir('public/fonts', { recursive: true });
for (const { name, file, variationAxes } of fonts) {
  const original = await readFile(`node_modules/${file}`);
  const subset = await subsetFont(original, characters, { targetFormat: 'woff2', variationAxes });
  await writeFile(`public/fonts/${name}.woff2`, subset);
  const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
  console.log(`${name.padEnd(24)} ${kb(original.length)} → ${kb(subset.length)}`);
}
