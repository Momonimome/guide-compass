import { test as base, expect, type Page } from '@playwright/test';

export { expect };

/** The scenes in page order, by id. */
export const SCENES = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'] as const;
export type SceneId = (typeof SCENES)[number];

/** What `?inspect` puts on the page (src/experience.ts). */
declare global {
  interface Window {
    guide?: {
      ctx: { jumpTo(y: number): void };
      scenes: { id: string; trigger: { start: number; end: number }; landing(): number }[];
    };
  }
}

/** The whole site as a visitor uses it. Every test also fails on any error along the way. */
export class Site {
  constructor(
    readonly page: Page,
    private readonly browserName: string,
  ) {}

  /** Opens the 3D story and waits until the preloader has cleared. */
  async openStory(address = './?inspect') {
    await this.page.goto(address);
    const root = this.page.locator('html');
    const hasWebGL = await root.evaluate((el) => el.classList.contains('is-motion'));
    // Only Chromium is sure to have WebGL on a machine without a graphics card.
    test.skip(!hasWebGL && this.browserName !== 'chromium', 'No WebGL in this browser');
    await expect(root).toHaveClass(/is-motion/);
    await this.isReady();
  }

  /** Waits for the scenes to be built and the preloader to clear. */
  async isReady() {
    await this.page.waitForFunction(
      () => window.guide && !document.documentElement.classList.contains('is-loading'),
      null,
      { timeout: 45_000 },
    );
  }

  /** Jumps to a share of the way through a scene, and lets a few frames pass. */
  async jumpTo(id: SceneId, share: number) {
    await this.page.evaluate(
      async ([sceneId, p]) => {
        const scene = window.guide?.scenes.find((s) => s.id === sceneId);
        if (!scene) throw new Error('Open the page with ?inspect');
        const { start, end } = scene.trigger;
        window.guide?.ctx.jumpTo(start + (end - start) * p);
        for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
      },
      [id, share] as const,
    );
  }

  /** The scene the pager marks as current. */
  get current() {
    return this.page.locator('.pager__mark[aria-current]');
  }
}

export const test = base.extend<{ site: Site; problems: string[] }>({
  /** Script errors, console errors (a blocked file is one) and requests to other sites. */
  problems: [
    async ({ page, baseURL }, use) => {
      const problems: string[] = [];
      const home = new URL(baseURL ?? '').origin;
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(message.text());
      });
      page.on('request', (request) => {
        const { protocol, origin } = new URL(request.url());
        if (protocol.startsWith('http') && origin !== home) problems.push(request.url());
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
  site: async ({ page, browserName }, use) => use(new Site(page, browserName)),
});
