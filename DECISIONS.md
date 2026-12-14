# Decisions

Choices the brief left open, each with one line of reasoning.

## Assets and build

- **Logo SVG.** Only `brand/guide-logo.jpeg` was supplied, so `scripts/trace-logo.mjs` traces it with potrace into `brand/guide-logo.svg` (`fill="currentColor"`). That gives one vector source for the footer, the 404 page and the engraving on the back.
- **Fonts.** The WOFF2 files are copied from `@fontsource` into `public/fonts/` and preloaded from `index.html`. Preload needs stable URLs, and nothing is fetched from another origin.
- **Config.** `src/config.ts` holds `WAITLIST_ENDPOINT`, `CONTACT_EMAIL`, `INSTAGRAM_URL`, `X_URL` and `SITE_URL`, all empty. A small Vite plugin swaps `<!--if:x-->` blocks and `{{SITE_URL}}` at build time, so the HTML never shows a dead link.
- **Waitlist with no endpoint and no email.** The submit pill reads `OPENING SOON` and is disabled, and so is the email field, so it never looks like it might send. With only `CONTACT_EMAIL` set, it becomes a `mailto:` link. Never a form that pretends to send.
- **Extra source files** beyond the brief's tree:
  - `experience.ts`: the lazy 3D chunk's entry, so the preloader can import it on its own.
  - `scenes/poses.ts`: the 3D frames as pure functions, shared by the live scenes and the poster capture.
  - `scenes/make.ts` and `scenes/types.ts`: the timeline helpers and scene interface.
  - `ui/form.ts`: the form logic, kept out of the S8 choreography.
- **Debug URL flags.**
  - `?motion` forces the full experience even when reduced motion is on, for testing. `?calm` forces the calm version.
  - `?static` forces the poster layout.
  - `?poster=<id>` renders one end frame for `npm run posters`.
- **One commit.** The brief asks for a commit after each phase. Instead, the owner reviewed the finished work and it was committed once.

## 3D model

- **Chain link size.** 2.6 × 1.7 mm is read as the link's centreline, not its outside size, so the 0.55 mm wire still interlocks at a 1.9 mm pitch.
- **One chain mesh.** A single `InstancedMesh` of 284 links blends between the pendant layout (S1–S5, S7–S8) and the line layout (S6). This avoids two meshes and a swap.
- **Matte black.** Metalness is 0.45, not 0.9, so the case catches a soft sheen from the studio. A fully metallic near-black reads as a hole on the black field.
- **Studio.** A large dim scrim above the lens is added to the three studio rectangles, so faces turned to the camera have a gradient instead of flat black.
- **Crystal reflections.** The crystal has its own studio environment without the fill card and front scrim, whose hard edges read as a band across the dial. Its reflections are capped at 55% specular and 75% environment, so the softbox reads as a hint. They fade to nothing during S3's push, before the camera goes macro.
- **S4 handoff.** The dot material is rendered with `toneMapped: false` and an emissive ramp. The 3D red then equals `#D4121A` exactly at the frame where the DOM circle takes over.
- **Quality tier.** Low tier starts if the first 40 frames average more than 22 ms. It turns off grain, uses a cheap transparent crystal and a lower-poly chain, and caps the pixel ratio at 1.
- **Card captures.** The main canvas is resized and its pixels drawn into a 2D canvas for each card. There is still one WebGL context. The studio is lifted during capture so matte black still reads on the ink card.
- **Card framings.** The crystal card shows the lid open from the side, because a closed lid hides the crystal. The chain card frames the left strand just above the bow, rolled so the links run on the diagonal.

## Scenes

- **S1.** `WITH` sits two grid steps right, so it crosses the case as in REF-B. The chain hangs in front of `LOOK`, and `IN` sits behind the case.
- **S3 and S4 push.** The push is one monotone curve through four knots:
  - the S2 frame;
  - the dial at 1.15 × the diagonal at S3 40%;
  - the dot at about 30% of the short side at S3 100%, so the end sentence fits under it;
  - red over the whole viewport at S4 40%.
- **S3 sentence.** It is set in ink, because it sits on the light grey dial and bone text would fail contrast.
- **S5 on phones.** It is a native horizontal scroller with centre snap, not a pinned truck. Pinning a 300vh horizontal truck under a thumb fights the native scroll.
- **S5 scale.** Cards scale with viewport width below 1280 and never grow past their 1440 sizes. The counter sits centred under the row.
- **S6 copy.** It is on its own fixed layer with `mix-blend-mode: difference`, because the brief's fitted `TIME` covers the bottom-left columns. The copy reads bone on black and ink on bone, and is never hidden behind `I` or `E`.
- **S6 end.** The camera pulls back from link macro to the resting frame over 80–92% on `power2.out`, matching the speed rule. On phones the case is capped at 62% of the width.
- **Pager.** Marks are 9 px rings on a 24 px pitch, which is also their touch target. The active mark stretches to a 26 px filled pill.
- **Grey interface theme.** From a third of S3 until the red in S4, the brushed dial sits under the top and bottom rows, so they turn ink (a fourth theme, `grey`). Bone text on the light dial would fail contrast.
- **S7 exit.** The finish pills and size controls fade out over the first 30% of the scroll into S8. On phones they would otherwise slide across the S8 dial.
- **Touch pills.** The pressed state uses a solid fill instead of the hover circle, because touch has no hover.
- **Breakpoint crossing.** Resizing across the 640 px phone breakpoint reloads the page. The two layouts use different pins, and a clean rebuild is more reliable than tearing them down live.
- **Alt text.** Each poster and card image describes the frame (for example, "Macro of the fluted crown and the bow from the front and above."). S7's posters repeat the visible copy, so they have empty `alt`.

## Performance

- **Motion code is loaded on demand.** GSAP, ScrollTrigger, Lenis and the preloader live in `src/motion.ts`, which loads only in motion mode. The static fallback ships about 2 KB of JS.
- **Static sections.** Offscreen sections use `content-visibility: auto` and skip style, layout and paint until they near the viewport.
- **Static fades.** The head script hides sections before first paint (`.is-fade`), so the script never restyles the whole page after load.
- **Grain.** It is a 128 px PNG tile (`scripts/make-grain.mjs`, 11 KB) instead of an SVG `feTurbulence` data URI. The filter was costly to paint on every full-screen layer.
- **`robots.txt`** allows everything. Without it, preview servers answer `/robots.txt` with the HTML page, and Lighthouse SEO flags it as invalid.
- **What the audit measures.** In headless Lighthouse here there is no WebGL, so the audit measures the poster fallback. The 3D path is verified with SwiftShader screenshots.

## Copy changes after the build (chosen by the owner)

These replace the brief's wording. Everything else in the copy is unchanged.

| Where | Brief | Now |
| --- | --- | --- |
| Top row | `INFO:` label before the three lines | Label removed; the three lines stay. |
| S1 tagline | No north. / *No needle.* | Your north. / *Your calling.* |
| S2 second line | This one *doesn't.* | This one *points to you.* |
| S4 red screen | YOU ARE / THE POINT / OF REFERENCE | YOU ARE / THE START / AND THE END |
| S8 line before alignment | Bring the dot home. | You are already *guide*d. ("guide" in italics, so the brand name shows inside the word.) |

## Motion changes after the build (chosen by the owner)

- **Reduced motion gets 3D, gently (`is-calm`).** The brief sent reduced-motion visitors to the poster layout. The owner chose to keep the 3D scroll story for them instead, made gentler: native scrolling (no Lenis glide), no idle sway or pointer parallax, no drop-in swing (the Compass fades in at rest), and in S4 the camera holds the S3 frame while the red fades up, instead of diving into the dot. Nav links and pager marks jump straight to their scene instead of scrolling through the ones between, and the S5 row still drags (native scroll, no glide on release). Only browsers without WebGL (or `?static`) get the poster layout now.
- **The dot follows you.** This replaces the brief's still dial. Once the lid is open past 15 degrees, the enamel dot leans toward the pointer on a damped spring. Far away, it rests near the rim on the pointer's side; over the dial, it slides under the pointer, up to 12.5 mm from the centre. It returns to the centre during the first 8% of S3, before the push into it. The spring may overshoot but is clamped at 14.8 mm, inside the dial's edge. In S8 the cursor's pull and the dot's lean meet, so alignment still works; the ring grows out of the leaned dot and settles on the dial's centre, and alignment only runs while the lid is fully open. In calm mode the spring is overdamped (no bounce).
- **The lid closes at the end.** As the footer scrolls in, the lid swings shut over the first 30% of a screen of scrolling, while the Compass is still in view. The dot keeps leaning toward the visitor until the lid covers it.
- **Drop-in intro.** The Compass falls from above the viewport (gravity, 0.72 s), the chain catches it with a 4.5 mm bounce, the catch kicks an 8 degree damped swing, and the 26 degree twist it arrives with unwinds. All of it settles by 4.6 s. A visitor who scrolls on before then keeps the remaining swing and twist in the next scene, so nothing jumps.

## Orbit text: words that belong to the object (chosen by the owner)

The owner asked that type stop scrolling across the 3D and instead read as part of it, like the lettering on a seal. One component, `src/ui/orbit.ts`, sets words on a circle around a point of the Compass. It follows that point every frame (centre, radius, tilt) and writes the letters in, in reading order. The words stay in the page as visually hidden text for screen readers; the drawn ring is `aria-hidden`.

- **S3, the seal.** "We took everything off the dial." arcs over the dot and "*What's left is you.*" sits upright under it. It writes itself in from 84% to 98% of S3 while turning 32 degrees into place. In S4 it grows with the dot as the camera dives in, turns a further 70 degrees, and fades out by 28%, before the red.
- **Start and end, as a pair.** On phones the hero line "Your north. *Your calling.*" hangs under the Compass and swings with it. It is written in once the chain has caught the drop-in. On desktop it keeps its place to the right, because a curve under the case would run into the "IN" of the headline. At the end, on every screen, "You are already *guide*d." hangs under the Compass the same way. It gives way to YOU ARE HERE. on alignment and comes back on release.
- **Font size** is the largest size in range at which each arc fits 86% of its half circle, so the same words fit a phone and a desktop.
- **S7 on phones.** The Compass sits lower (47% from the top, not 38%), clear of the three-line title.

## Hosting and robustness

- **The fallback to the still layout lasts one page load.** When the 3D cannot start, or the graphics card drops the WebGL context and does not give it back within 4 seconds, the page reloads once into the still layout using a session flag. The head script reads and clears the flag. It used to add `?static` to the address, which stuck: one bad moment of the graphics card kept every later reload on the still version. If the context comes back, the page reloads straight into motion.
- **GitHub Pages.** The build reads `BASE_PATH` (default `/`), and Vite prefixes every asset path in the HTML and CSS with it. The 404 page links back with `%BASE_URL%`. The deploy workflow takes `BASE_PATH` and `SITE_URL` from the Pages settings (`actions/configure-pages`), so a custom domain works without edits.
- **WebGL 2 only.** three.js r187 needs WebGL 2, so the head script no longer accepts WebGL 1. A WebGL 1 browser goes straight to the still layout instead of loading the 3D chunk first.
- **Phones held sideways get the still layout.** On a landscape phone (touch, under 500px tall) the desktop composition has about 390px of height, and the S5 and S8 layers overlap. The still layout works at any width. Turning the phone upright reloads into motion at the same section. `?motion` overrides this.
- **The place is kept across the site's own reloads.** Crossing the phone breakpoint or turning a phone sideways reloads the page; the scene and its progress are saved for that reload, and the page opens there without the drop-in.
- **Licence.** Code and design are all rights reserved (`UNLICENSED` in package.json). The fonts are OFL 1.1, and their notices ship with them in `public/fonts/OFL.txt`.
- **Not published:** `refs/` (third-party reference images used for the brief), `reports/` (regenerated by `npm run audit`) and `.claude/` (local app settings).

## Final pass before publishing

- **The 3D is sized from the canvas, not the window.** On phones the window shrinks while the browser toolbar shows, but the 100vh canvas and scenes do not. Sizing from the canvas keeps the Compass in proportion and the curved text on it, and toolbar moves no longer rebuild every scroll trigger mid-scroll.
- **Toolbar-safe bottom text.** `--vb` (100lvh − 100dvh) is the strip of a 100vh scene hidden under a phone's toolbar. Text pinned to a scene's bottom is lifted by it.
- **Motion is frame-rate independent.** The cursor, pills, preloader counter, pointer parallax and S8 flash ease by elapsed time, so they feel the same at 30, 60, 120 or 240 Hz.
- **The fixed bottom row steps aside at the footer** (`.is-end`), so it never sits on the full-width GUIDE.
- **Hidden copy stays readable.** S1, S3 and S4 text fades with opacity, not visibility, and S6 keeps a visually hidden copy in reading order.
- **The FLIP button's label carries its state** (FLIP or FRONT). It is no longer also a pressed toggle.
