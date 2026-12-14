// Site settings. Every value is empty by default.
// - A link whose value is empty is not rendered.
// - WAITLIST_ENDPOINT set: the form posts JSON { email } to it.
// - WAITLIST_ENDPOINT empty and CONTACT_EMAIL set: the button becomes a mailto: link.
// - Both empty: the button is disabled and reads OPENING SOON.
// These are read at build time (vite.config.ts) and at run time (src/ui/form.ts).

export const WAITLIST_ENDPOINT = '';
export const CONTACT_EMAIL = '';
export const INSTAGRAM_URL = '';
export const X_URL = '';
export const SITE_URL = '';
