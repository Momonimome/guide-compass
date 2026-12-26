import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './site';

/* Accessibility, checked with axe against WCAG 2.2 AA and its own best practices. */

/** `scene` leaves the other scenes out: axe cannot see that they are off screen. */
async function check(page: Page, scene?: string) {
  const axe = new AxeBuilder({ page });
  if (scene) axe.exclude(`.scene:not([data-scene="${scene}"])`);
  const { violations } = await axe
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  const summary = violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map((n) => n.target).join(', ')}`,
  );
  expect(summary).toEqual([]);
}

test('the still layout', async ({ page }) => {
  await page.goto('./?static');
  // Sections fade in on arrival. Show them all, so that each one's contrast is measured.
  await page.evaluate(() => {
    for (const scene of document.querySelectorAll('.scene')) scene.classList.add('is-in');
  });
  await page.waitForTimeout(400);
  await check(page);
});

for (const [id, share] of [
  ['s1', 0],
  ['s5', 0.5],
  ['s7', 1],
  ['s8', 1],
] as const) {
  test(`the 3D story at ${id}`, async ({ site, page }) => {
    await site.openStory('./?inspect&calm');
    await site.jumpTo(id, share);
    await page.waitForTimeout(1200); // the interface changes colour
    await check(page, id);
  });
}

test('the 404 page', async ({ page }) => {
  await page.goto('./404.html');
  await check(page);
});
