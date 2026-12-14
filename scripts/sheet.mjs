// Contact sheet of shots: node scripts/sheet.mjs <prefix> <scenes comma list> <out>
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const [prefix, scenes, out] = process.argv.slice(2);
const pct = ['000', '025', '050', '075', '100'];
const rows = scenes.split(',').map((s) => pct.map((p) => `${prefix}-${s}-${p}.jpg`));
const tw = Number(process.argv[5] || 400);
const ar = Number(process.argv[6] || 900 / 1440);
const img = (f) => fs.existsSync(`shots/${f}`) ? `<img src="data:image/jpeg;base64,${fs.readFileSync(`shots/${f}`).toString('base64')}">` : '<div></div>';
const html = `<style>body{margin:0;background:#333;font:12px sans-serif;color:#fff}.g{display:grid;grid-template-columns:repeat(5,${tw}px);gap:4px;padding:4px}img{width:${tw}px;height:${tw * ar}px;object-fit:cover;display:block}</style><div class="g">${rows.flat().map(img).join('')}</div>`;
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: tw * 5 + 24, height: 200 } });
await p.setContent(html);
await p.screenshot({ path: out, fullPage: true });
await b.close();
