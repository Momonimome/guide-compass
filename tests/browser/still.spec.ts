import { CONTACT_EMAIL, WAITLIST_ENDPOINT } from '../../src/config';
import { expect, SCENES, test } from './site';

/* The still layout, the page without JavaScript, and the 404 page. */

test('tells the whole story in pictures', async ({ page }) => {
  await page.goto('./?static');
  for (const id of SCENES) {
    const scene = page.locator(`[data-scene="${id}"]`);
    await scene.scrollIntoViewIfNeeded();
    await expect(scene.getByRole('heading').first()).toBeVisible();
  }
  const pictures = page.locator('main img:visible');
  expect(await pictures.count()).toBeGreaterThan(8);
  for (const picture of await pictures.all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).toHaveJSProperty('complete', true);
    expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
});

test('shows each finish from both sides', async ({ page }) => {
  await page.goto('./?static');
  const shown = page.locator('.s7__poster .poster:not([hidden])');
  await expect(shown).toHaveAttribute('data-finish', 'black');
  await page.getByRole('button', { name: 'GUNMETAL' }).click();
  await page.getByRole('button', { name: 'FLIP' }).click();
  await expect(shown).toHaveCount(1);
  await expect(shown).toHaveAttribute('data-finish', 'gunmetal');
  await expect(shown).toHaveAttribute('data-side', 'back');
});

for (const width of [320, 768, 1280, 1920]) {
  test(`fits a window ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./?static');
    await expect(page.getByRole('link', { name: 'RESERVE' }).first()).toBeInViewport({ ratio: 1 });
    const overflow = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return scrollWidth - clientWidth;
    });
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('the form is closed until the waitlist opens', async ({ page }) => {
  test.skip(Boolean(WAITLIST_ENDPOINT || CONTACT_EMAIL), 'The waitlist is open');
  await page.goto('./?static');
  await expect(page.getByRole('textbox', { name: 'Email address' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'OPENING SOON' })).toBeDisabled();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('everything can still be read', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.preloader')).toBeHidden();
    await expect(page.getByRole('heading', { name: 'YOU ARE HERE.' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'FLIP' })).toBeHidden();
  });
});

test('the 404 page leads home', async ({ page }) => {
  await page.goto('./404.html');
  await expect(page.getByRole('heading', { name: 'NO NORTH HERE.' })).toBeVisible();
  await page.getByRole('link', { name: 'BACK TO THE COMPASS' }).click();
  await expect(page).toHaveTitle(/Look Within/);
});
