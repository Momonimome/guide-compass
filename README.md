# GUIDE Compass

**A scroll-driven 3D product site for a compass with no needle, no north, and one red dot.**

**Live site:** https://momonimome.github.io/guide-compass/

![The GUIDE Compass hanging through the words LOOK WITHIN, the opening frame of the site](docs/hero.jpg)

GUIDE is a pendant compass with nothing on its dial. This site tells its story in eight scenes, driven by scrolling. A real-time 3D model of the compass drops in on its chain, opens, and lets the camera dive into its dot. The words are part of the object: they curve around it like the lettering on a seal.

## What's in it

- **One live 3D model, no video.** The compass, chain, crystal and engraving are built in code with three.js, lit by a generated studio. The S5 product cards and every fallback poster are rendered from that same model.
- **The dot follows you.** Once the lid opens, the red enamel dot leans toward your cursor on a damped spring. At the end, the cursor and the dot meet, and the lid closes over it.
- **Type that orbits the object.** Lines are set on circles around the compass and the dot. They follow the 3D projection every frame and write themselves in letter by letter.
- **Scroll as a timeline.** GSAP ScrollTrigger scrubs every scene, forwards and backwards. Lenis smooths the wheel on desktop.
- **Respectful by default.**
  - Reduced-motion visitors get a calm version: the same story, with nothing moving on its own.
  - Browsers without WebGL 2, and phones held sideways, get a still layout made of rendered posters.
  - Keyboard and screen reader users get every word and control.
  - Lighthouse scores 100 for Accessibility, Best Practices and SEO on both the 3D and the still layout, with no layout shift.
- **Fast.** About 54 KB of JavaScript (gzipped) before the 3D chunk, the 3D chunk requested in parallel, and no requests to other origins.

![The S5 scene: a row of product cards rendered from the 3D model, on a bone field](docs/object.jpg)

## Built with

Vite · TypeScript · three.js · GSAP ScrollTrigger · Lenis · Playwright (screenshot review) · Lighthouse (performance budgets)

## How it was made

- [brand/BRIEF.md](brand/BRIEF.md) is the original build prompt.
- [DECISIONS.md](DECISIONS.md) records every choice the brief left open, and where the final site differs from it.
- [REVIEW.md](REVIEW.md) logs each review round: the defects found in screenshots and code review, and their fixes.

## Run it

You need Node 22.19 or newer (CI uses Node 24).

```sh
npm install
npm run dev
```

The dev server runs at http://localhost:5173/.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload. |
| `npm run build` | Type-checks, then builds the static site into `dist/`. |
| `npm run preview` | Serves `dist/` at http://localhost:4173/. |
| `npm run shots` | Screenshots every scene at 0/25/50/75/100% (1440×900, 1920×1080, 390×844), plus the still layout, into `shots/`. It needs the dev server running, or pass a URL: `node scripts/shots.mjs <url> [1440x900[:s3,s4]]`. |
| `npm run posters` | Renders each scene's end frame into `public/posters/`, the S5 card images into `public/posters/cards/`, and the share image `public/og.jpg`, all from the live 3D model. It needs the dev server running. Run it again after changing the model, materials or framings. |
| `npm run audit` | Builds, checks the JS budgets, then runs Lighthouse (mobile preset) against `vite preview` twice: the still layout, which carries the performance budget, and the 3D path. Reports go to `reports/`. |

`node scripts/make-grain.mjs` regenerates the grain tile `public/grain.png`, and `node scripts/make-touch-icon.mjs` the home-screen icon `public/apple-touch-icon.png`. `node scripts/trace-logo.mjs` re-traces `brand/guide-logo.jpeg` into `brand/guide-logo.svg`.

`shots` and `posters` drive the installed Google Chrome through Playwright with software WebGL (SwiftShader). Each page takes around 15 seconds to load that way.

### Useful URL flags

- Visitors with reduced motion turned on get the calm version: the same 3D scroll story, with no smooth-scroll glide, no idle sway, no drop-in swing, and a fade to red instead of the dive into the dot.
- `?motion` forces the full experience even with reduced motion on.
- `?calm` forces the calm version.
- `?static` forces the poster layout, which is also what browsers without WebGL 2 or JavaScript get, and phones held sideways (`?motion` overrides that).
- `?q=low` forces the low quality tier.

## Deploy

### GitHub Pages (set up in this repository)

`.github/workflows/deploy.yml` builds the site and publishes it on every push to `main`. It reads the Pages address and passes two values to the build:

- `BASE_PATH` (`/<repository>/` for a project site, `/` for a custom domain). Vite prefixes every asset path with it.
- `SITE_URL` (the full address). It fills the canonical link, `og:url` and the share image URL.

Pages must use **GitHub Actions** as its source (Settings → Pages → Build and deployment).

To try a sub-path build locally in Git Bash, use `MSYS_NO_PATHCONV=1 BASE_PATH=/guide-compass/ npm run build`. Without `MSYS_NO_PATHCONV=1`, Git Bash rewrites the path into a Windows folder.

### Any other static host

Any static host works (Netlify, Vercel, Cloudflare Pages, S3, nginx):

- Build command: `npm run build`
- Output directory: `dist`
- `dist/404.html` is the not-found page. Most hosts pick it up by name. On nginx, set `error_page 404 /404.html;`.

The site makes no requests to other origins at runtime. Fonts, posters and the 3D model are all bundled.

## Config still to fill in

Everything lives in `src/config.ts` and is read at build time. Rebuild after changing it.

| Value | Status | Effect while empty |
| --- | --- | --- |
| `WAITLIST_ENDPOINT` | **empty** | The form's submit pill reads `OPENING SOON` and is disabled. Set it to a URL that accepts a `POST` of `{ "email": "..." }` as JSON to switch the form on. |
| `CONTACT_EMAIL` | **empty** | No contact link in the footer. If it is set and the endpoint is not, the waitlist button becomes a `mailto:` link. |
| `INSTAGRAM_URL` | **empty** | No Instagram link in the footer. |
| `X_URL` | **empty** | No X link in the footer. |
| `SITE_URL` | **empty** (filled by CI on GitHub Pages) | No canonical link and no share image. On GitHub Pages the workflow sets it from the Pages address. For other hosts, set it to the production origin, for example `https://guidecompass.com`, so link previews show the share image. |

## Layout of the code

```
index.html, 404.html       all copy, in final form, readable with JavaScript off
src/main.ts                static fallback; loads src/motion.ts and the 3D chunk in motion mode
src/motion.ts              GSAP, Lenis, preloader; awaits the 3D chunk
src/config.ts              site settings (waitlist, links, SITE_URL), read at build time
src/fallback.ts            the one-load fallback to the still layout
src/resume.ts              keeps the visitor's place across a reload on rotation
src/notfound.ts            the 404 page's cursor and pill
src/experience.ts          the 3D chunk: stage, card captures, scenes, director
src/gl/                    renderer, studio light, materials, Compass and chain models
src/scenes/                S0–S8, one file each, plus poses.ts (every 3D frame)
src/ui/                    cursor, orbit text, pills, pager, menu, form, theme, text splitting
src/styles/                tokens, base, UI components, the static layout, one file per scene
scripts/                   shots, posters, audit, contact sheets, logo tracing
```

## Licence

- **Code and design:** © 2026 the GUIDE Compass owner, all rights reserved. You are welcome to read the code and learn from it. Please do not reuse it, or the GUIDE name, logo (`brand/`) or product design, without permission.
- **Fonts:** Anton, Outfit and Instrument Serif, under the SIL Open Font License 1.1. See [public/fonts/OFL.txt](public/fonts/OFL.txt).
- **Libraries:** three.js, GSAP and Lenis, under their own licences, installed through npm.
