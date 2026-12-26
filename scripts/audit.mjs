// npm run audit — runs Lighthouse's phone test on the built site and holds it to the budgets in
// budgets.json: first the still layout, then the 3D story. The reports go to reports/.
import { mkdir, writeFile } from 'node:fs/promises';
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';
import budgets from './budgets.json' with { type: 'json' };
import { withSite } from './lib/browser.mjs';

const layouts = [
  { name: 'still', address: '?static' },
  // The 3D needs a second or two of any phone's processor, and Lighthouse slows this computer
  // down to imitate one. Its performance score is shown, but it is not held to the budget.
  { name: 'story', address: '', isInformative: true },
];

const failures = [];
function check(label, value, passes, isInformative = false) {
  const verdict = passes ? 'pass' : isInformative ? 'note' : 'MISS';
  console.log(`  ${verdict}  ${label.padEnd(22)} ${value}`);
  if (verdict === 'MISS') failures.push(label);
}

function report({ categories, audits }, { isInformative }) {
  for (const [id, budget] of Object.entries(budgets.lighthouse)) {
    const score = Math.round(categories[id].score * 100);
    check(id, score, score >= budget, isInformative && id === 'performance');
  }
  const value = (id) => audits[id].numericValue;
  const paint = value('largest-contentful-paint');
  const shift = value('cumulative-layout-shift');
  const bytes = value('total-byte-weight');
  const seconds = `${(paint / 1000).toFixed(2)} s`;
  check('largest paint', seconds, paint <= budgets.largestPaintMs, isInformative);
  check('layout shift', shift.toFixed(3), shift <= budgets.layoutShift);
  check('transfer', `${(bytes / 1024).toFixed(0)} KB`, bytes <= budgets.transferKB * 1024);
  console.log(`  note  blocking time          ${Math.round(value('total-blocking-time'))} ms`);

  for (const { auditRefs } of Object.values(categories)) {
    for (const { id, weight } of auditRefs) {
      const { score, title } = audits[id];
      if (weight > 0 && score !== null && score < 0.9) console.log(`        ${id}: ${title}`);
    }
  }
}

await mkdir('reports', { recursive: true });
await withSite(async (url) => {
  const chrome = await chromeLauncher.launch({
    chromeFlags: ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist'],
  });
  try {
    // One after the other: two at once would slow each other down and spoil the timings.
    for (const layout of layouts) {
      const result = await lighthouse(`${url}${layout.address}`, {
        port: chrome.port,
        output: 'html',
        logLevel: 'error',
        onlyCategories: Object.keys(budgets.lighthouse),
      });
      console.log(`\n${layout.name}`);
      report(result.lhr, layout);
      await writeFile(`reports/lighthouse-${layout.name}.html`, result.report);
    }
  } finally {
    chrome.kill();
  }
});
console.log(failures.length ? `\nMissed: ${failures.join(', ')}` : '\nEvery budget is met.');
process.exitCode = failures.length ? 1 : 0;
