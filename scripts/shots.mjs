// npm run shots — Playwright captures every scene at 0, 25, 50, 75 and 100% of its scroll,
// at 1440x900, 1920x1080 and 390x844, plus one still-layout (?static) pass. Output: shots/.
// Needs a running server: `npm run dev` (default http://localhost:5173) or pass a URL.
// Headless Chromium has no GPU here, so it runs with SwiftShader (software GL).
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:5173/';
const ONLY = process.argv[3] || ''; // e.g. "1440x900" or "1440x900:s3"
const OUT = 'shots';
fs.mkdirSync(OUT, { recursive: true });

const viewports = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '390x844', width: 390, height: 844, mobile: true },
];
const [onlyVp, onlyScene] = ONLY.split(':');
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const errors = [];

for (const vp of viewports) {
  if (onlyVp && onlyVp !== vp.name) continue;
  const page = await browser.newPage({
    viewport: { width: vp.width, height: vp.height },
    isMobile: !!vp.mobile, hasTouch: !!vp.mobile, deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
  });
  page.setDefaultTimeout(120000); // software GL is slow at 1920x1080
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${vp.name}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`${vp.name}: ${e.message}`));
  await page.goto(BASE);
  await page.waitForFunction(() => window.__guide && getComputedStyle(document.querySelector('.preloader')).visibility === 'hidden', null, { timeout: 120000 });
  await page.mouse.move(vp.width * 0.62, vp.height * 0.46);
  await page.waitForTimeout(7000); // intro (4.6 s drop-in, slower under software GL)
  const scenes = await page.evaluate(() => window.__guide.scenes.map((s) => ({ id: s.id, start: s.start(), end: s.end() })));
  for (const s of scenes) {
    if (onlyScene && !onlyScene.split(',').includes(s.id)) continue;
    for (const pct of [0, 25, 50, 75, 100]) {
      const y = Math.round(s.start + ((s.end - s.start) * pct) / 100);
      await page.evaluate((top) => {
        const g = window.__guide;
        if (g.lenis) g.lenis.scrollTo(top, { immediate: true, force: true });
        else window.scrollTo(0, top);
      }, y);
      // Software GL runs at a few fps, so wait until the scrubbed timeline has caught up,
      // then long enough for 0.25-0.3s interface transitions to finish.
      await page.waitForTimeout(600);
      let last = -1;
      for (let t = 0; t < 30; t++) {
        const pr = await page.evaluate((id) => window.__guide.scenes.find((x) => x.id === id).progress(), s.id);
        if (Math.abs(pr - last) < 0.002) break;
        last = pr;
        await page.waitForTimeout(500);
      }
      await page.waitForTimeout(1500);
      const file = `${OUT}/${vp.name}-${s.id}-${String(pct).padStart(3, '0')}.jpg`;
      await page.screenshot({ path: file, type: 'jpeg', quality: 70 });
    }
  }
  if (!onlyScene) {
    await page.evaluate(() => { const g = window.__guide; g.lenis ? g.lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0); });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${OUT}/${vp.name}-back-to-top.jpg`, type: 'jpeg', quality: 70 });
  }
  await page.close();
  console.log('done', vp.name);
}

// Still-layout pass (?static): the poster layout that browsers without WebGL and phones on
// their side get, one shot per section, desktop and phone. (Reduced motion gets the calm 3D.)
if (!ONLY || ONLY === 'static') {
  for (const vp of [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    page.on('pageerror', (e) => errors.push(`static ${vp.name}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`static ${vp.name}: ${m.text()}`); });
    const u = new URL(BASE);
    u.searchParams.set('static', '');
    await page.goto(u.href);
    // One viewport shot per section, scrolled into place, after its 0.3s fade.
    // (Not one full-page shot: offscreen sections use content-visibility and only render near the viewport.)
    const ids = await page.evaluate(() => [...document.querySelectorAll('.scene, .footer')].map((e, i) => { e.dataset.k = String(i); return e.classList[1] || 'footer'; }));
    for (let i = 0; i < ids.length; i++) {
      await page.evaluate((k) => document.querySelector(`[data-k="${k}"]`).scrollIntoView(), String(i));
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${OUT}/static-${vp.name}-${ids[i]}.jpg`, type: 'jpeg', quality: 60 });
    }
    await page.close();
  }
}

await browser.close();
console.log(errors.length ? `Errors:\n${errors.join('\n')}` : 'No console errors.');
