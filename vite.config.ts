import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as config from './src/config.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/**
 * Build-time HTML pass. Everything it produces is static markup:
 * - inlines brand/guide-logo.svg, or the word GUIDE when the file is missing;
 * - keeps or drops <!--if:name-->…<!--/if--> blocks from the values in src/config.ts;
 * - fills {{NAME}} with config values (HTML-escaped).
 */
// On GitHub Pages the deploy workflow passes the live address; elsewhere src/config.ts does.
const SITE_URL = (process.env.SITE_URL || config.SITE_URL).replace(/\/+$/, '');

function sitePlugin(): Plugin {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const conds: Record<string, boolean> = {
    endpoint: config.WAITLIST_ENDPOINT !== '',
    email: config.WAITLIST_ENDPOINT === '' && config.CONTACT_EMAIL !== '',
    none: config.WAITLIST_ENDPOINT === '' && config.CONTACT_EMAIL === '',
    instagram: config.INSTAGRAM_URL !== '',
    x: config.X_URL !== '',
    contact: config.CONTACT_EMAIL !== '',
    site: SITE_URL !== '',
  };
  const values: Record<string, string> = { ...config, SITE_URL };
  return {
    name: 'guide-site-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
      const logoPath = at('./brand/guide-logo.svg');
      const logo = fs.existsSync(logoPath)
        ? fs.readFileSync(logoPath, 'utf8').trim().replace('<svg ', '<svg class="logo-svg" aria-hidden="true" focusable="false" ')
        : '<span class="logo-word" aria-hidden="true">GUIDE</span>';
      return html
        .replace(/<!--GUIDE_LOGO-->/g, logo)
        .replace(/<!--if:(\w+)-->([\s\S]*?)<!--\/if-->/g, (_m, c: string, body: string) => (conds[c] ? body : ''))
        .replace(/\{\{(\w+)\}\}/g, (_m, k: string) => esc(values[k] ?? ''));
      },
    },
  };
}

export default defineConfig({
  root,
  // GitHub Pages serves the site from /<repo>/; the deploy workflow sets BASE_PATH.
  // Vite then prefixes every asset path in the HTML and CSS. Locally it stays '/'.
  base: process.env.BASE_PATH || '/',
  plugins: [sitePlugin()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      input: { main: at('./index.html'), notfound: at('./404.html') },
    },
  },
});
