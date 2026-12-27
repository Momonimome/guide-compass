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
  // Sections fade in on arrival. Show them all at once, without the fade: a line that is still
  // half faded would fail for its contrast.
  await page.evaluate(() => {
    for (const part of document.querySelectorAll<HTMLElement>('.scene > *')) {
      part.style.transition = 'none';
      part.parentElement?.classList.add('is-in');
    }
  });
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
