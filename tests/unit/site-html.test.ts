import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  contentSecurityPolicy,
  type Parts,
  readParts,
  renderPage,
  robotsTxt,
  type SiteConfig,
  sitemapXml,
} from '../../build/site-html';

const root = new URL('../../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

const EMPTY: SiteConfig = {
  WAITLIST_ENDPOINT: '',
  CONTACT_EMAIL: '',
  INSTAGRAM_URL: '',
  X_URL: '',
  SITE_URL: '',
  GOOGLE_SITE_VERIFICATION: '',
};
const FULL: SiteConfig = {
  WAITLIST_ENDPOINT: 'https://waitlist.test/join',
  CONTACT_EMAIL: 'hello@guide.test',
  INSTAGRAM_URL: 'https://instagram.test/guide',
  X_URL: 'https://x.test/guide',
  SITE_URL: 'https://guide.test',
  GOOGLE_SITE_VERIFICATION: 'abc123',
};

let parts: Parts;
beforeAll(async () => {
  parts = await readParts(root);
});
const home = (config: SiteConfig) => renderPage(read('index.html'), config, parts);

describe('the page, with nothing filled in', () => {
  it('leaves nothing out and nothing half done', () => {
    for (const page of [home(EMPTY), renderPage(read('404.html'), EMPTY, parts)]) {
      expect(page.match(/\{\{|<!--if|<!--\/if|<!--[A-Z_]+-->/g)).toBeNull();
      expect(page.match(/(?:href|src|content|action)=""/g)).toBeNull();
    }
  });

  it('says OPENING SOON and closes the field', () => {
    const page = home(EMPTY);
    expect(page).toContain('OPENING SOON');
    expect(page).toMatch(/<input[^>]*\sdisabled/);
    expect(page).not.toContain('RESERVE YOURS');
  });

  it('asks nothing of any other site', () => {
    const addresses = home(EMPTY).match(/(?:src|href|srcset|action)="(?:https?:)?\/\/[^"]*"/g);
    expect(addresses).toBeNull();
  });
});

describe('the page, with everything filled in', () => {
  it('links the accounts, and has a canonical address and share image', () => {
    const page = home(FULL);
    expect(page).toContain('href="https://instagram.test/guide"');
    expect(page).toContain('href="https://x.test/guide"');
    expect(page).toContain('href="mailto:hello@guide.test"');
    expect(page).toContain('<link rel="canonical" href="https://guide.test/">');
    expect(page).toContain('content="https://guide.test/og.jpg"');
    expect(page).toContain('content="abc123"');
  });

  it('opens the form, and posts it even without JavaScript', () => {
    const page = home(FULL);
    expect(page).toMatch(/<form[^>]*action="https:\/\/waitlist\.test\/join" method="post"/);
    expect(page).not.toMatch(/<input[^>]*\sdisabled/);
    expect(page).not.toContain('OPENING SOON');
  });

  it('opens a mail instead when there is an address but no endpoint', () => {
    const page = home({ ...FULL, WAITLIST_ENDPOINT: '' });
    expect(page).toMatch(/<a class="pill reserve__btn" href="mailto:hello@guide\.test">/);
    expect(page).not.toContain('<input');
  });

  it('has valid structured data', () => {
    const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(home(FULL))?.[1];
    expect(JSON.parse(json ?? '')).toMatchObject({
      '@type': 'WebSite',
      url: 'https://guide.test/',
    });
  });
});

it('escapes values', () => {
  const page = home({ ...FULL, CONTACT_EMAIL: '"><script>alert(1)</script>' });
  expect(page).not.toContain('<script>alert(1)');
});

it('keeps a block inside another only when both are wanted', () => {
  const nested = '<!--if:field-->a<!--if:closed-->b<!--/if-->c<!--/if-->';
  expect(renderPage(nested, EMPTY, parts)).toBe('abc');
  expect(renderPage(nested, FULL, parts)).toBe('ac');
  expect(() => renderPage('<!--if:site-->a', EMPTY, parts)).toThrow(/never closed/);
});

it('stops the build at a misspelt name', () => {
  expect(() => renderPage('<!--if:instagrm-->x<!--/if-->', EMPTY, parts)).toThrow(/instagrm/);
  expect(() => renderPage('{{SITE_ULR}}', EMPTY, parts)).toThrow(/SITE_ULR/);
});

it('has every picture it names, in every size', () => {
  const page = home(EMPTY);
  const files = [...page.matchAll(/\/posters\/[\w/-]+\.(?:avif|jpg)/g)].map(([file]) => file);
  expect(files.length).toBeGreaterThan(50);
  expect(files.filter((file) => !existsSync(new URL(`public${file}`, root)))).toEqual([]);
});

describe('the Content-Security-Policy', () => {
  it('allows the inline script that is really in the page', () => {
    const inline = /<script>([\s\S]*?)<\/script>/.exec(home(EMPTY))?.[1] ?? '';
    const hash = createHash('sha256').update(inline).digest('base64');
    expect(contentSecurityPolicy(parts.headScript, '')).toContain(`'sha256-${hash}'`);
  });

  it('lets the form post to the waitlist, and nowhere else', () => {
    const policy = contentSecurityPolicy('', FULL.WAITLIST_ENDPOINT);
    expect(policy).toContain("connect-src 'self' https://waitlist.test;");
    expect(contentSecurityPolicy('', '')).not.toContain('https:');
    expect(policy).not.toContain('unsafe');
  });
});

it('writes robots.txt and the sitemap for the real address', () => {
  expect(robotsTxt('')).not.toContain('Sitemap');
  expect(robotsTxt('https://guide.test')).toContain('Sitemap: https://guide.test/sitemap.xml');
  expect(sitemapXml('https://guide.test', '2026-12-26')).toContain(
    '<loc>https://guide.test/</loc>',
  );
});

describe('the copy', () => {
  /** Everything a visitor can read or hear: text, alternative text and labels. */
  const copy = () => {
    const page = home(FULL).replace(/<(script|style|svg)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, ' ');
    const spoken = [...page.matchAll(/\s(?:alt|aria-label|placeholder|content)="([^"]*)"/g)];
    return `${page.replace(/<[^>]+>/g, ' ')} ${spoken.map(([, text]) => text).join(' ')}`;
  };

  it('keeps to the brand’s rules', () => {
    expect(copy()).not.toMatch(/[!?]/);
    expect(copy()).not.toMatch(/\p{Extended_Pictographic}(?<!©)/u);
    expect(copy()).not.toMatch(/\b(discover|unleash|elevate|journey|experience|premium|luxury)/i);
  });

  it('keeps the lines the owner chose', () => {
    const text = copy().replace(/\s+/g, ' ');
    for (const line of ['Your north.', 'Your calling.', 'points to you.', 'YOU ARE HERE.']) {
      expect(text).toContain(line);
    }
  });
});
