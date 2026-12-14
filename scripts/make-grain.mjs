// Writes public/grain.png: a 128 x 128 tile of white speckles with random alpha (16 levels),
// used by the .grain overlay. A plain bitmap is far cheaper to paint than an SVG feTurbulence filter.
import fs from 'node:fs';
import zlib from 'node:zlib';

const N = 128;
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const raw = Buffer.alloc(N * (1 + N * 2));
for (let y = 0; y < N; y++) {
  const row = y * (1 + N * 2);
  raw[row] = 0; // filter: none
  for (let x = 0; x < N; x++) {
    raw[row + 1 + x * 2] = 255; // grey
    raw[row + 2 + x * 2] = Math.floor(rnd() * 16) * 17; // alpha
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
ihdr[8] = 8; ihdr[9] = 4; // 8-bit grey + alpha
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
]);
fs.writeFileSync('public/grain.png', png);
console.log('public/grain.png', png.length, 'bytes');
