/**
 * Everything that is filled in at launch. Each value may stay empty, and the page adapts:
 * a link without a value is left out, and the form shows OPENING SOON until it has somewhere
 * to send to. docs/LAUNCH.md goes through them one by one.
 *
 * Read at build time by build/site-html.ts and in the browser by src/main.ts. Nothing here is
 * secret: it all ends up in the page.
 */

/**
 * Receives the waitlist as a JSON POST: { "email": "name@example.com" }. Without JavaScript the
 * browser sends the same field as an ordinary form.
 */
export const WAITLIST_ENDPOINT = '';

/** Shown as EMAIL in the footer. Without an endpoint, RESERVE YOURS opens a mail to it. */
export const CONTACT_EMAIL = '';

export const INSTAGRAM_URL = '';
export const X_URL = '';

/** The site's full address, for the canonical link, the sitemap and share previews. */
export const SITE_URL = '';

/** The code from Google Search Console's "HTML tag" check. */
export const GOOGLE_SITE_VERIFICATION = '';
