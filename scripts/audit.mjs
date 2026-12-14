// npm run audit — builds the site, checks the bundle budgets, then runs Lighthouse (mobile preset)
// against `vite preview` and checks the score budgets. Reports are saved to reports/.
// Exit code 1 if any budget is missed.
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const PORT = 4173;
const URL = `http://localhost:${PORT}/`;
const fails = [];
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const check = (label, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${detail}`);
  if (!ok) fails.push(label);
};

// ---------- 1. Build ----------
if (!process.argv.includes('--no-build')) execSync('npm run build', { stdio: 'inherit' });

// ---------- 2. Bundle budgets ----------
const dist = 'dist';
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const gz = (f) => zlib.gzipSync(fs.readFileSync(path.join(dist, f)), { level: 9 }).length;
// The 3D chunk is experience-*.js. Everything else the home page can load before it counts as
// "JavaScript before the 3D chunk" (entry, motion boot, GSAP, Lenis, shared UI).
const allJs = fs.readdirSync(path.join(dist, 'assets')).filter((f) => f.endsWith('.js')).map((f) => `assets/${f}`);
const notFound = fs.readFileSync(path.join(dist, '404.html'), 'utf8');
const home = [...html.matchAll(/(?:src|href)="\/([^"]+\.js)"/g)].map((m) => m[1]);
const nfOnly = allJs.filter((f) => path.basename(f).startsWith('notfound-'));
const lazy = allJs.filter((f) => path.basename(f).startsWith('experience-'));
const before = allJs.filter((f) => !lazy.includes(f) && !nfOnly.includes(f));
const beforeKb = before.reduce((s, f) => s + gz(f), 0);
const lazyKb = lazy.reduce((s, f) => s + gz(f), 0);
check('JavaScript before the 3D chunk <= 120 KB gz', beforeKb <= 120 * 1024, `${kb(beforeKb)} (${before.join(', ')})`);
check('3D chunk <= 220 KB gz', lazyKb <= 220 * 1024, `${kb(lazyKb)} (${lazy.join(', ')})`);

// ---------- 3. Lighthouse ----------
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' });
await new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error('preview server did not start')), 30000);
  server.stdout.on('data', (d) => { if (String(d).includes(String(PORT))) { clearTimeout(t); res(); } });
});

const chrome = await chromeLauncher.launch({
  chromeFlags: ['--headless=new', '--no-first-run', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
// Two runs. The still layout (?static) carries every budget: it is what Lighthouse can measure
// fairly. The 3D path runs here on SwiftShader (software GL, no GPU), which turns each frame
// into seconds of main-thread work, so its Performance score is printed but not budgeted;
// its Accessibility, Best Practices, SEO and layout-shift budgets still apply.
const runs = {};
try {
  for (const [name, url] of [['static', `${URL}?static`], ['motion', URL]]) {
    const result = await lighthouse(url, {
      port: chrome.port, output: ['html', 'json'], logLevel: 'error',
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
    });
    runs[name] = result.lhr;
    fs.mkdirSync('reports', { recursive: true });
    fs.writeFileSync(`reports/lighthouse-mobile-${name}.html`, result.report[0]);
    fs.writeFileSync(`reports/lighthouse-mobile-${name}.json`, result.report[1]);
  }
} finally {
  await chrome.kill();
  server.kill();
}

for (const [name, lhr] of Object.entries(runs)) {
  console.log(`\n${name === 'static' ? 'Still layout (?static)' : '3D path (software GL)'}:`);
  const score = (id) => Math.round(lhr.categories[id].score * 100);
  if (name === 'static') check('Lighthouse Performance >= 90', score('performance') >= 90, String(score('performance')));
  else console.log(`INFO  Lighthouse Performance (software GL, not budgeted)  ${score('performance')}`);
  check('Lighthouse Accessibility = 100', score('accessibility') === 100, String(score('accessibility')));
  check('Lighthouse Best Practices = 100', score('best-practices') === 100, String(score('best-practices')));
  check('Lighthouse SEO = 100', score('seo') === 100, String(score('seo')));
  const lcp = lhr.audits['largest-contentful-paint'].numericValue;
  if (name === 'static') check('LCP < 2.5 s', lcp < 2500, `${(lcp / 1000).toFixed(2)} s`);
  const cls = lhr.audits['cumulative-layout-shift'].numericValue;
  check('CLS < 0.02', cls < 0.02, cls.toFixed(3));
  const bytes = lhr.audits['total-byte-weight'].numericValue;
  check('Total transfer <= 900 KB', bytes <= 900 * 1024, kb(bytes));
  for (const cat of ['accessibility', 'best-practices', 'seo']) {
    for (const ref of lhr.categories[cat].auditRefs) {
      const a = lhr.audits[ref.id];
      if (ref.weight > 0 && a.score !== null && a.score < 1) console.log(`      ${cat}: ${a.id} — ${a.title}`);
    }
  }
}

console.log(fails.length ? `\n${fails.length} budget(s) missed.` : '\nAll budgets met. Reports: reports/lighthouse-mobile-static.html, reports/lighthouse-mobile-motion.html');
process.exit(fails.length ? 1 : 0);
