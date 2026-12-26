// npm run icons — draws the small bitmap files in public/: the home-screen icons, which are the
// favicon's red dot on black, and the film-grain tile.
import sharp from 'sharp';

/** The favicon's proportions: a dot 12 across on a field of 32. Square, as phones round it. */
async function icon(size, file) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
    <rect width="32" height="32" fill="#050505"/><circle cx="16" cy="16" r="6" fill="#D4121A"/>
  </svg>`;
  await sharp(Buffer.from(svg), { density: (72 * size) / 32 })
    .resize(size, size)
    .png({ palette: true })
    .toFile(`public/${file}`);
}

/** White speckles of random strength. A fixed seed keeps the file the same on every run. */
async function grain(size, file) {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pixels = Buffer.alloc(size * size * 2);
  for (let i = 0; i < pixels.length; i += 2) {
    pixels[i] = 255;
    pixels[i + 1] = Math.floor(random() * 16) * 17;
  }
  await sharp(pixels, { raw: { width: size, height: size, channels: 2 } })
    .png({ palette: true, colours: 16 })
    .toFile(`public/${file}`);
}

await Promise.all([
  icon(180, 'apple-touch-icon.png'),
  icon(192, 'icon-192.png'),
  icon(512, 'icon-512.png'),
  grain(128, 'grain.png'),
]);
