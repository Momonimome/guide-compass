import type { Page } from '@playwright/test';
import { expect, SCENES, test } from './site';

/* The 3D story. */

test('plays from the first scene to the footer without an error', async ({ site, page }) => {
  await site.openStory();
  await expect(page.getByRole('heading', { level: 1, name: 'Look within' })).toBeAttached();
  await expect(page.locator('.hero__line--look')).toBeVisible();
  for (const id of SCENES) {
    for (const share of [0, 0.5, 1]) await site.jumpTo(id, share);
  }
  await expect(site.current).toHaveAttribute('data-to', 's8');
  await page.locator('.footer').scrollIntoViewIfNeeded();
  await expect(page.getByRole('img', { name: 'GUIDE', exact: true })).toBeInViewport();
});

test('every mark of the pager leads to its scene', async ({ site, page }) => {
  test.slow();
  await site.openStory('./?inspect&calm'); // calm goes there at once
  for (const id of SCENES.toReversed()) {
    await page.locator(`.pager__mark[data-to="${id}"]`).click();
    await expect(site.current).toHaveAttribute('data-to', id);
    await expect(page.locator(`[data-scene="${id}"]`)).toBeFocused();
  }
});

test('changes finish, size and side', async ({ site, page }) => {
  await site.openStory('./?inspect&calm');
  await site.jumpTo('s7', 1);
  const silver = page.getByRole('button', { name: 'BRUSHED SILVER' });
  await silver.click();
  await expect(silver).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Closest to an heirloom')).toBeVisible();
  await expect(page.getByText('hits hardest here')).toBeHidden();

  await page.getByRole('button', { name: '35 MM' }).click();
  await expect(page.locator('.ruler__v')).toHaveText('35');
  const flipped = page.getByRole('button', { name: 'FRONT' });
  await expect(async () => {
    if (await flipped.isHidden()) {
      await page.getByRole('button', { name: 'FLIP' }).click({ timeout: 1000 });
    }
    await expect(flipped).toBeVisible({ timeout: 500 });
  }).toPass(); // refused while the Compass is still turning

  // The other scenes need the dial, so it turns back by itself.
  await site.jumpTo('s8', 1);
  await expect(page.locator('.s7__flip')).toHaveText('FLIP');
});

test('a chosen finish stays filled when the pointer flicks away', async ({
  site,
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'On touch the button has a plain background');
  await site.openStory('./?inspect&calm');
  await site.jumpTo('s7', 1);
  const silver = page.getByRole('button', { name: 'BRUSHED SILVER' });
  await silver.click();
  await page.mouse.move(1000, 200);
  await expect(async () => {
    const pill = await silver.boundingBox();
    const fill = await silver.locator('.pill__fill').boundingBox();
    if (!pill || !fill) throw new Error('Not drawn yet');
    expect(fill.x).toBeLessThan(pill.x);
    expect(fill.x + fill.width).toBeGreaterThan(pill.x + pill.width);
  }).toPass();
});

test('an address with an anchor opens at its scene', async ({ site, page }) => {
  await site.openStory('./?inspect&calm#reserve');
  await expect(site.current).toHaveAttribute('data-to', 's8');
  await expect(page.getByRole('heading', { name: 'YOU ARE HERE.' })).toBeInViewport();
});

test('the keyboard reaches the content first, and the links on the cards', async ({
  site,
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'A phone has no Tab key');
  await site.openStory('./?inspect&calm');
  await page.locator('body').press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeInViewport();

  // Its card starts off screen, and the page scrolls to bring it in.
  const sizes = page.locator('.card--sizes a');
  await sizes.focus();
  await expect(sizes).toBeInViewport({ ratio: 1 });
  await expect(site.current).toHaveAttribute('data-to', 's5');

  // The next control has faded behind the fixed rows, until it has the focus.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'MATTE BLACK' })).toBeFocused();
  await expect(site.current).toHaveAttribute('data-to', 's7');
  await expect(page.locator('.s7__finishes')).toHaveCSS('opacity', '1');

  // There is no pointer to bring to the dot, and the last line rises all the same.
  await site.jumpTo('s8', 1);
  await expect(page.locator('.s8__title .ch').last()).toBeInViewport();
});

test('the row of cards ends at the margin, also after a resize', async ({
  site,
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'On phones the row scrolls by itself');
  await site.openStory('./?inspect&calm');
  const last = page.locator('.card--engraving');
  for (const width of [1280, 1000]) {
    await page.setViewportSize({ width, height: 720 });
    await expect(async () => {
      await site.jumpTo('s5', 1);
      const box = await last.boundingBox();
      const right = (box?.x ?? 0) + (box?.width ?? 0);
      expect(right).toBeGreaterThan(width - 60);
      expect(right).toBeLessThan(width);
    }).toPass(); // the refit waits until the window has stopped changing
  }
});

/** Swipes 200 px to the left across the middle of the cards, and says how far they went. */
async function swipeCards(page: Page) {
  const card = page.locator('.card--dot');
  const left = async () => (await card.boundingBox())?.x ?? 0;
  const before = await left();
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const start = { x: 0.8 * width, y: 0.6 * height };
  const devtools = await page.context().newCDPSession(page);
  const touch = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    touchPoints: { x: number; y: number }[],
  ) => devtools.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [start]);
  for (let moved = 10; moved <= 200; moved += 10) {
    await touch('touchMove', [{ x: start.x - moved, y: start.y }]);
  }
  await touch('touchEnd', []);
  return async () => before - (await left());
}

test('a finger swipes the cards on a phone', async ({ site, page, isMobile }) => {
  test.skip(!isMobile || test.info().project.name !== 'phone', 'Only Chrome takes a real swipe');
  await site.openStory('./?inspect&calm');
  await site.jumpTo('s5', 0); // where the menu leads, with S4's spacer still on top
  const distance = await swipeCards(page);
  await expect.poll(distance).toBeGreaterThan(100);
});

test.describe('on a tablet', () => {
  test.use({ viewport: { width: 820, height: 1180 }, hasTouch: true });

  test('a finger drags the cards', async ({ site, page }) => {
    test.skip(test.info().project.name !== 'desktop', 'Only Chrome takes a real swipe');
    await site.openStory('./?inspect&calm');
    await site.jumpTo('s5', 0);
    const distance = await swipeCards(page);
    await expect.poll(distance).toBeGreaterThan(150);
  });
});

test.describe('on the smallest phone', () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test('every control stays on the screen', async ({ site, page, isMobile }) => {
    test.skip(!isMobile, 'A phone’s layout');
    await site.openStory('./?inspect&calm');
    await site.jumpTo('s7', 1);
    for (const control of await page.locator('.s7 button, .bottomrow button, .bottomrow a').all()) {
      const box = await control.boundingBox();
      expect(box?.x).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
    }
  });
});

test('visitors who ask for less motion get the calm version', async ({ site, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await site.openStory();
  await expect(page.locator('html')).toHaveClass(/is-calm/);
  await expect(page.locator('html')).not.toHaveClass(/lenis/);
});

test('the phone menu opens, keeps the focus, and closes', async ({ site, page, isMobile }) => {
  test.skip(!isMobile, 'Wide screens show the links themselves');
  await site.openStory('./?inspect&calm');
  const button = page.getByRole('button', { name: 'MENU' });
  const menu = page.getByRole('navigation', { name: 'Menu', exact: true });
  await button.click();
  await expect(menu.getByRole('link', { name: 'OBJECT' })).toBeFocused();
  await expect(page.locator('main')).toHaveAttribute('inert', '');

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();

  await button.click();
  await menu.getByRole('link', { name: 'TIME' }).click();
  await expect(menu).toBeHidden();
  await expect(site.current).toHaveAttribute('data-to', 's6');
});

test('keeps the visitor’s place when the window changes height', async ({
  site,
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Resizes a desktop window');
  await site.openStory('./?inspect&calm');
  await site.jumpTo('s7', 1);
  for (const height of [900, 620]) {
    await page.setViewportSize({ width: 1280, height });
    await expect
      .poll(() => page.locator('.s7').evaluate((el) => Math.round(el.getBoundingClientRect().top)))
      .toBe(0);
    await expect(page.locator('canvas.stage')).toHaveJSProperty('clientHeight', height);
  }
});

test('keeps the visitor’s place when the layout has to change', async ({
  site,
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Resizes a desktop window');
  await site.openStory('./?inspect&calm');
  await site.jumpTo('s7', 1);
  const reloaded = page.waitForEvent('load');
  await page.setViewportSize({ width: 420, height: 800 });
  await reloaded;
  await site.isReady();
  await expect(site.current).toHaveAttribute('data-to', 's7');
});

test('falls back to the still layout when the 3D cannot be loaded', async ({ page, problems }) => {
  await page.route(/\/assets\/three-/, (route) => route.abort());
  await page.goto('./');
  await expect(page.locator('html')).toHaveClass(/is-static/);
  await expect(page.locator('.s1 .poster')).toBeVisible();
  problems.length = 0; // the browser reports the files this test has blocked
});
