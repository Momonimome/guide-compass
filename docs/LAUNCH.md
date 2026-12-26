# Launch checklist

The site is finished and runs as it is. This list holds what only its owner can supply: accounts,
addresses and a domain. Every item is optional and independent, and until it is done the page hides
the part that needs it. Nothing shown to a visitor is ever a dead link or a form that cannot send.

All values live in [`src/config.ts`](../src/config.ts). Fill one in, run `npm run check` and
`npm run test:browser`, commit and push. CI tests the result again and publishes it.

## 1. Open the waitlist

`WAITLIST_ENDPOINT` is a web address that accepts a `POST` with the JSON body
`{ "email": "name@example.com" }` and answers with any 2xx status. Form services such as Formspree,
Basin or Getform give you one, and so does a small function of your own. Visitors without
JavaScript send the same `email` field as an ordinary form, so it should accept both.

- [ ] The service allows requests from the site's address (its CORS setting).
- [ ] It asks new sign-ups to confirm by email, and offers a way to unsubscribe.
- [ ] Set `WAITLIST_ENDPOINT`. The form opens by itself, and the page's Content-Security-Policy
      starts to allow that one address.
- [ ] Sign up with your own address on the live site and check that it arrives.
- [ ] Collecting email addresses usually calls for a privacy notice. Add one, and link it beside
      the form.

_Until then:_ the button reads OPENING SOON and the form is switched off. With only `CONTACT_EMAIL`
set, RESERVE YOURS opens a mail to that address instead.

## 2. Contact and social links

- [ ] `CONTACT_EMAIL` adds EMAIL to the footer. The address becomes public, so use one made for it.
- [ ] `INSTAGRAM_URL` and `X_URL` add their links to the footer.

## 3. A domain of its own

On GitHub Pages:

- [ ] Add the domain under Settings → Pages → Custom domain, and set the DNS records it asks for.
- [ ] Run the workflow again at once: Actions → CI → Run workflow. The site's address is built into
      its pages, and until then the new domain shows them without styles or pictures.
- [ ] Tick **Enforce HTTPS** once the certificate is ready, and run the workflow once more, so that
      the canonical link starts with `https`.

On Cloudflare Pages or Netlify (both are free at this size, and both send the security and caching
headers in [`public/_headers`](../public/_headers), which GitHub Pages cannot):

- [ ] Connect the repository. Build command `npm run build`, output folder `dist`.
- [ ] Set `SITE_URL` in `src/config.ts`, or as an environment variable there.
- [ ] Switch off the old address, so that search engines see only one. In
      [`ci.yml`](../.github/workflows/ci.yml), delete the `deploy` job, the steps that use
      `configure-pages` and `upload-pages-artifact`, and every line that names `BASE_PATH`,
      `SITE_URL` or `base_path`; the checks go on without them. Then unpublish the site under
      Settings → Pages.

## 4. Search and sharing

- [ ] Add the site to [Google Search Console](https://search.google.com/search-console). Its "HTML
      tag" method gives a code for `GOOGLE_SITE_VERIFICATION`. Then submit `/sitemap.xml`.
- [ ] Paste the live address into a chat app and check the preview: title, sentence, picture.

## 5. On real devices

Automated tests cover the browser engines, but not how a phone feels in the hand.

- [ ] iPhone, Safari: the opening, S5's row under a thumb, the form's keyboard, turning the phone.
- [ ] Android, Chrome: the same, on the slowest phone you can borrow.
- [ ] A Mac trackpad and a mouse wheel: the pace of the long scroll.
- [ ] CI runs Safari's and Firefox's engines, but does not yet hold a deployment back for them.
      Once both are reliably green, delete `continue-on-error` in
      [`ci.yml`](../.github/workflows/ci.yml).

## 6. Later

- **Changing the product.** After any change to the model, its materials or its light, run
  `npm run posters`: every still picture on the site is a photograph of the live model.
- **Changing the copy.** All of it is in `index.html`. The fonts hold the characters of an English
  keyboard and the usual typographic marks. For anything else, add to the list in
  `scripts/fonts.mjs` and run `npm run fonts`.
- **Updating packages.** `npm outdated`, then `npm run check` and `npm run test:browser`.
- **Undoing a deployment.** Revert the commit and push, or run an earlier CI run again.
