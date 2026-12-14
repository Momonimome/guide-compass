// Writes public/apple-touch-icon.png: 180 x 180, the favicon's red dot on black (iOS home
// screen and older Safari, which do not use the SVG favicon). Square: iOS rounds the corners.
import fs from 'node:fs';
import zlib from 'node:zlib';

const N = 180, R = 34; // dot diameter 68px: the favicon's r 6 of 32, at this size
const BG = [0x05, 0x05, 0x05], RED = [0xd4, 0x12, 0x1a];
const raw = Buffer.alloc(N * (1 + N * 3));
for (let y = 0; y < N; y++) {
  const row = y * (1 + N * 3);
  for (let x = 0; x < N; x++) {
    // 4 x 4 supersampling for a smooth edge.
    let k = 0;
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
      const dx = x + (sx + 0.5) / 4 - N / 2, dy = y + (sy + 0.5) / 4 - N / 2;
      if (dx * dx + dy * dy <= R * R) k++;
    }
    k /= 16;
    for (let c = 0; c < 3; c++) raw[row + 1 + x * 3 + c] = Math.round(BG[c] + (RED[c] - BG[c]) * k);
  }
}
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(N, 0); ihdr.writeUInt32BE(N, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
]);
fs.writeFileSync(new URL('../public/apple-touch-icon.png', import.meta.url), png);
console.log('public/apple-touch-icon.png', png.length, 'bytes');
