import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { minifySync, type Plugin, transformWithOxc } from 'vite';
import { TOO_SHORT } from '../src/lib/viewport.ts';

/**
 * Finishes the HTML pages at build time, so that everything a visitor receives is static:
 *
 *   <!--GUIDE_LOGO-->             the logo, as inline SVG
 *   <!--HEAD_SCRIPT-->            src/head.ts, compiled and minified
 *   <!--if:name-->…<!--/if-->     kept or dropped, depending on src/config.ts
 *   {{NAME}}                      a value from src/config.ts, escaped
 *   <img data-widths="720 1440">  wrapped in a <picture> with AVIF at those widths
 *
 * It also adds a Content-Security-Policy, and writes robots.txt and sitemap.xml.
 */

export interface SiteConfig {
  WAITLIST_ENDPOINT: string;
  CONTACT_EMAIL: string;
  INSTAGRAM_URL: string;
  X_URL: string;
  SITE_URL: string;
  GOOGLE_SITE_VERIFICATION: string;
}

export interface Parts {
  logo: string;
  headScript: string;
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** What each <!--if:name--> block waits for. */
const conditions = (config: SiteConfig): Record<string, boolean> => ({
  site: config.SITE_URL !== '',
  verification: config.GOOGLE_SITE_VERIFICATION !== '',
  instagram: config.INSTAGRAM_URL !== '',
  x: config.X_URL !== '',
  contact: config.CONTACT_EMAIL !== '',
  // The reserve form posts to the endpoint, or is a link that opens a mail, or is not open yet.
  endpoint: config.WAITLIST_ENDPOINT !== '',
  mail: config.WAITLIST_ENDPOINT === '' && config.CONTACT_EMAIL !== '',
  closed: config.WAITLIST_ENDPOINT === '' && config.CONTACT_EMAIL === '',
  field: config.WAITLIST_ENDPOINT !== '' || config.CONTACT_EMAIL === '',
});

export function renderPage(html: string, config: SiteConfig, { logo, headScript }: Parts): string {
  const isMet = conditions(config);
  const values = { ...config } as Record<string, string>;
  // Innermost blocks first, so that one may stand inside another.
  const block = /<!--if:(\w+)-->((?:(?!<!--if:)[\s\S])*?)<!--\/if-->/g;
  const keepOrDrop = (_: string, name: string, content: string) => {
    if (!(name in isMet)) throw new Error(`Unknown condition: ${name}`);
    return isMet[name] ? content : '';
  };
  let page = html;
  while (page.includes('<!--if:')) {
    const next = page.replace(block, keepOrDrop);
    if (next === page) throw new Error('An <!--if:--> block is never closed');
    page = next;
  }
  return page
    .replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
      if (!(name in values)) throw new Error(`Unknown value: ${name}`);
      return escapeHtml(values[name]);
    })
    .replace(/<img\b[^>]*\sdata-widths="([\d ]+)"[^>]*>/g, renderPicture)
    .replace('<!--GUIDE_LOGO-->', () => logo)
    .replace('<!--HEAD_SCRIPT-->', () => `<script>${headScript}</script>`);
}

/** Offers the AVIF versions that scripts/posters.mjs makes. The JPEG stays as the fallback. */
function renderPicture(img: string, widths: string): string {
  const src = /\ssrc="([^"]+)\.jpg"/.exec(img)?.[1];
  const sizes = /\ssizes="([^"]+)"/.exec(img)?.[1];
  if (!src || !sizes) throw new Error(`A picture needs src and sizes: ${img}`);
  const srcset = widths
    .split(' ')
    .map((width) => `${src}-${width}.avif ${width}w`)
    .join(', ');
  const fallback = img.replace(/\s(?:data-widths|sizes)="[^"]*"/g, '');
  return `<picture><source type="image/avif" srcset="${srcset}" sizes="${sizes}">${fallback}</picture>`;
}

/**
 * Only this site's own files may load, and the one inline script is allowed by its hash. If the
 * waitlist is on, its address may be posted to as well.
 */
export function contentSecurityPolicy(headScript: string, endpoint: string): string {
  const hash = createHash('sha256').update(headScript).digest('base64');
  const waitlist = endpoint ? ` ${new URL(endpoint).origin}` : '';
  return [
    "default-src 'none'",
    `script-src 'self' 'sha256-${hash}'`,
    "style-src 'self'",
    "img-src 'self' blob:", // blob: the logo, on its way to being engraved
    "font-src 'self'",
    "manifest-src 'self'",
    `connect-src 'self'${waitlist}`,
    `form-action 'self'${waitlist}`,
    "base-uri 'none'",
  ].join('; ');
}

export const robotsTxt = (siteUrl: string) =>
  `User-agent: *\nAllow: /\n${siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ''}`;

export const sitemapXml = (siteUrl: string, lastModified: string) =>
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeHtml(siteUrl)}/</loc>
    <lastmod>${lastModified}</lastmod>
  </url>
</urlset>
`;

/** The logo and the head script, ready to be put into a page. */
export async function readParts(root: URL): Promise<Parts> {
  const logo = readFileSync(new URL('brand/guide-logo.svg', root), 'utf8').trim();
  const file = new URL('src/head.ts', root);
  const source = readFileSync(file, 'utf8').replaceAll('{{TOO_SHORT}}', TOO_SHORT);
  const { code } = await transformWithOxc(source, 'head.ts', { target: 'es2022' });
  return {
    logo: logo.replace('<svg ', '<svg class="logo" aria-hidden="true" focusable="false" '),
    headScript: minifySync('head.js', code).code.trim(),
  };
}

export function siteHtml(root: URL, config: SiteConfig): Plugin {
  let isBuild = false;
  return {
    name: 'guide:site-html',
    configResolved({ command }) {
      isBuild = command === 'build';
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        const parts = await readParts(root); // read each time, so the dev server shows edits
        const page = renderPage(html, config, parts);
        if (!isBuild) return page; // the dev server needs its own inline scripts and styles
        const policy = contentSecurityPolicy(parts.headScript, config.WAITLIST_ENDPOINT);
        const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
        return page.replace('<meta charset="utf-8">', (charset) => `${charset}\n  ${meta}`);
      },
    },
    generateBundle() {
      const emit = (fileName: string, source: string) =>
        this.emitFile({ type: 'asset', fileName, source });
      emit('robots.txt', robotsTxt(config.SITE_URL));
      if (config.SITE_URL) {
        emit('sitemap.xml', sitemapXml(config.SITE_URL, new Date().toISOString().slice(0, 10)));
      }
    },
  };
}
