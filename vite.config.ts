import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { siteHtml } from './build/site-html.ts';
import * as config from './src/config.ts';

const root = new URL('./', import.meta.url);
const file = (path: string) => fileURLToPath(new URL(path, root));

// The deploy workflow knows where the site will live and passes it in; src/config.ts is for
// everywhere else. BASE_PATH is /<repository>/ on a GitHub Pages project site.
const siteUrl = (process.env.SITE_URL || config.SITE_URL).replace(/\/+$/, '');

export default defineConfig({
  root: file('.'),
  base: process.env.BASE_PATH || '/',
  plugins: [siteHtml(root, { ...config, SITE_URL: siteUrl })],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0, // the Content-Security-Policy does not allow data: addresses
    chunkSizeWarningLimit: 700, // three.js, which loads behind the preloader
    rolldownOptions: {
      input: { main: file('index.html'), notfound: file('404.html') },
      output: {
        // Libraries change less often than the site, so they get files of their own to cache.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three/ },
            { name: 'scroll', test: /node_modules[\\/](gsap[\\/](ScrollTrigger|Observer)|lenis)/ },
            { name: 'gsap', test: /node_modules[\\/]gsap/ },
          ],
        },
      },
    },
  },
});
