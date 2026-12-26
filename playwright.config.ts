import { defineConfig, devices } from '@playwright/test';

/*
 * The browser tests. They drive the built site, from the same address and with the same base
 * path it will have when it is live: `npm run build` first.
 *
 * On a developer's machine they run in the installed Chrome. CI adds Safari's and Firefox's
 * engines; to use those here too, run `npx playwright install` once and set ALL_BROWSERS=1.
 */
const PORT = 4300;
const ci = Boolean(process.env.CI);
const address = `http://127.0.0.1:${PORT}${process.env.BASE_PATH || '/'}`;

const chrome = {
  channel: ci ? undefined : 'chrome',
  launchOptions: {
    // CI has no graphics card, so Chrome is allowed to draw WebGL in software.
    args: ci ? ['--enable-unsafe-swiftshader'] : ['--enable-gpu', '--ignore-gpu-blocklist'],
  },
};

export default defineConfig({
  testDir: 'tests/browser',
  outputDir: 'reports/browser-tests',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  workers: ci ? 2 : 4,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: ci ? [['github'], ['list']] : 'line',
  use: { baseURL: address, screenshot: 'only-on-failure', trace: 'on-first-retry' },
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: address,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...chrome } },
    { name: 'phone', use: { ...devices['Pixel 7'], ...chrome } },
    ...(ci || process.env.ALL_BROWSERS
      ? [
          { name: 'safari', use: devices['Desktop Safari'] },
          { name: 'iphone', use: devices['iPhone 15'] },
          { name: 'firefox', use: devices['Desktop Firefox'] },
        ]
      : []),
  ],
});
