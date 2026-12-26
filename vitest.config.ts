import { defineConfig } from 'vitest/config';

// The unit tests. Files that need a page say so in their first line. The tests that open the
// real site in real browsers are in tests/browser, and run with Playwright.
export default defineConfig({
  test: { include: ['tests/unit/**/*.test.ts'], restoreMocks: true },
});
