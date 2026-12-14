// Traces brand/guide-logo.jpeg (white on black) into a tight, single-colour SVG.
import potrace from 'potrace';
import fs from 'node:fs';

const src = 'brand/guide-logo.jpeg';
const t = new potrace.Potrace();
t.setParameters({ threshold: 128, blackOnWhite: false, color: '#ECE8DF', turdSize: 4, optTolerance: 0.3 });
t.loadImage(src, (err) => {
  if (err) throw err;
  const tag = t.getPathTag();
  const d = tag.match(/ d="([^"]+)"/)[1];
  // bounding box from the path numbers
  const nums = d.match(/-?\d+(\.\d+)?/g).map(Number);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = nums[i], y = nums[i + 1];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const vb = [Math.floor(minX), Math.floor(minY), Math.ceil(maxX - minX), Math.ceil(maxY - minY)];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>\n`;
  fs.writeFileSync('brand/guide-logo.svg', svg);
  console.log('viewBox', vb.join(' '), 'bytes', svg.length);
});
