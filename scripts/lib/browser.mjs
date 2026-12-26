import { chromium } from '@playwright/test';
import { build, preview } from 'vite';

/** Serves the built site on a free port while `use(url)` runs. Builds it first, if asked. */
export async function withSite(use, { fresh = true } = {}) {
  if (fresh) await build({ logLevel: 'warn' });
  const server = await preview({
    logLevel: 'warn',
    preview: { host: '127.0.0.1', port: 4400, open: false },
  });
  try {
    return await use(server.resolvedUrls.local[0]);
  } finally {
    await server.close();
  }
}

/** Opens Chrome on the computer's own graphics card, which draws far faster than software. */
export const launchChrome = () =>
  chromium.launch({
    channel: 'chrome',
    args: ['--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'],
  });

/** Collects everything that goes wrong on a page, for the end of a run. */
export function watchErrors(page, label, errors) {
  page.on('pageerror', (error) => errors.push(`${label}: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${label}: ${message.text()}`);
  });
}
