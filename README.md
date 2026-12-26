# GUIDE Compass

**A scroll-driven 3D product site for a compass with no needle, no north, and one red dot.**

[**See it live**](https://momonimome.github.io/guide-compass/) ·
[![CI](https://github.com/Momonimome/guide-compass/actions/workflows/ci.yml/badge.svg)](https://github.com/Momonimome/guide-compass/actions/workflows/ci.yml)

![The GUIDE Compass hanging through the words LOOK WITHIN, the opening frame of the site](docs/hero.jpg)

GUIDE is a pendant compass with nothing on its dial. The site tells its story in eight scenes, driven
by scrolling. A live 3D model of the Compass drops in on its chain, opens, and lets the camera fall
into its dot.

## Highlights

- **The Compass is code.** No video and no model file: case, chain, crystal and engraving are built
  with three.js and lit by a virtual studio. Every still picture on the site is a photograph of that
  same model.
- **The dot follows you.** When the lid opens, the red enamel dot leans toward your pointer on a
  spring. At the end the two meet, and the lid closes.
- **Words belong to the object.** Lines curve around the Compass like the lettering on a seal, follow
  it on every frame, and write themselves in.
- **Everyone gets the whole story.** Visitors who prefer less motion get a calm version of the 3D.
  Browsers without WebGL 2 or JavaScript get it in pictures. Every word and control works from the
  keyboard and in a screen reader.
- **It is quick and private.** The still layout ships under 5 KB of JavaScript, the 3D loads behind a
  preloader, and nothing is ever requested from another site.

![The S5 scene: a row of product cards on a bone field, each a picture of the 3D model](docs/object.jpg)

## Quality

Every push is linted, type-checked, tested and measured before it goes live.

| Check                  | What it covers                                                                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`        | Biome, strict TypeScript, unit tests (Vitest), the build, and the size budgets.                                                                                         |
| `npm run test:browser` | The built site in real browsers (Playwright): the full story, both layouts, keyboard, WCAG 2.2 AA with axe. Any console error or request to another site fails the run. |
| `npm run audit`        | Lighthouse's phone test against [the budgets](scripts/budgets.json). Reports go to `reports/`.                                                                          |

Lighthouse, phone test, December 2026:

| Version      | Performance | Accessibility | Best practices | SEO | Largest paint | Layout shift | Transfer |
| ------------ | ----------- | ------------- | -------------- | --- | ------------- | ------------ | -------- |
| Still layout | 98 to 100   | 100           | 100            | 100 | 1.7 s         | 0            | 116 KB   |
| 3D story     | 70          | 100           | 100            | 100 | 0.8 s         | 0            | 339 KB   |

The 3D story's lower number is the cost of building a live 3D scene on a processor that the test
slows down four times. It happens behind the preloader, and [DECISIONS.md](docs/DECISIONS.md#speed)
says what is done about it.

## Run it

You need Node 22.19 or newer. The browser tests, `shots`, `posters` and `audit` also use the
installed Google Chrome.

```sh
npm install
npm run dev
```

| Script                   | What it does                                                                                   |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| `npm run dev`            | Development server at http://localhost:5173/.                                                  |
| `npm run build`          | Builds the static site into `dist/`. `npm run preview` serves it.                              |
| `npm run format`         | Formats the code and fixes what Biome can fix.                                                 |
| `npm run shots`          | Photographs every scene as it plays, and lays the frames out as contact sheets in `shots/`.    |
| `npm run posters`        | Redraws every still picture from the live model. Run it after changing the model or its light. |
| `npm run fonts`, `icons` | Cuts the fonts to the characters in use; draws the icons and the film grain.                   |

These work on any address, live or local:

| Address   | Shows                                             |
| --------- | ------------------------------------------------- |
| `?calm`   | The version for visitors who prefer less motion.  |
| `?static` | The still layout, for browsers without WebGL 2.   |
| `?motion` | The full 3D, whatever the visitor's settings say. |
| `?q=low`  | The 3D as weak graphics chips draw it.            |

## How it is built

Vite, strict TypeScript, three.js, GSAP ScrollTrigger and Lenis. There is no framework: the page is
one HTML file that reads well with JavaScript off, and the code brings it to life.

```
index.html, 404.html   all the copy, in its final form
build/site-html.ts     finishes the HTML at build time: config, pictures, security policy, sitemap
src/head.ts            picks the layout before first paint (inlined into the page)
src/main.ts            loads the version that was picked
src/boot.ts            the preloader and smooth scrolling, while the 3D loads
src/experience.ts      puts the 3D story together
src/director.ts        runs it: one ordered call per frame
src/gl/                the Compass, its chain, materials, light and camera
src/scenes/            S0 to S8, one file each; poses.ts holds every 3D framing
src/ui/                cursor, orbit text, buttons, pager, menu, form
src/styles/            tokens, base, interface, and one file per scene
scripts/               pictures, fonts, icons, budgets and audits
tests/                 unit tests, and browser tests
```

- [docs/DECISIONS.md](docs/DECISIONS.md) explains the choices behind the design and the code.
- [docs/REVIEW.md](docs/REVIEW.md) logs each round of review: what was wrong, and how it was fixed.
- [docs/LAUNCH.md](docs/LAUNCH.md) lists what is left to fill in: waitlist, links and domain.
- [brand/BRIEF.md](brand/BRIEF.md) is the brief it all started from.

## Deploy

A push to `main` runs [the CI workflow](.github/workflows/ci.yml), which publishes to GitHub Pages
exactly the build it has tested.

Any other static host works too: build with `npm run build` and serve `dist/`. Set `SITE_URL` in
`src/config.ts` to the site's address, and `BASE_PATH` in the environment if it lives in a subfolder.
Cloudflare Pages and Netlify also pick up the security and caching headers in `public/_headers`.

## Licence

- **Code and design:** © 2026 the GUIDE Compass owner, all rights reserved. You are welcome to read
  the code and learn from it. Please do not reuse it, or the GUIDE name, logo or product design,
  without permission.
- **Fonts:** Anton, Outfit and Instrument Serif, under the
  [SIL Open Font License 1.1](public/fonts/OFL.txt).
- **Libraries:** three.js, GSAP and Lenis, under their own licences, installed through npm.
