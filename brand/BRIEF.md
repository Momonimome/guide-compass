# GUIDE Compass website: Claude Code build prompt

Nov 16, 2026 · @Mman

Sections 1 to 11 are the prompt for Claude Code; the first section is for you and says how to run it.

## How to use this (for you, not for Claude Code)

Give Claude Code the brief as a file plus the three images, so nothing is lost in a paste.

1. Make an empty folder, for example `guide-compass-site`.
2. Inside it make `refs/` and save your three reference images with these exact names: `ref-a-product-hero.jpg` (a product hero on a laptop screen), `ref-b-black-wordmark.png` (a black page with a name across the top), `ref-c-light-cards.png` (a light page with a split heading and a row of cards).
3. Inside it make `brand/` and save the GUIDE logo as `guide-logo.jpeg`, white on transparent. If you skip this, the site falls back to the word GUIDE in type.
4. Export this doc as Markdown and save it in the folder as `BRIEF.md`. Copying sections 1 to 11 into a file works too.
5. Open Claude Code in that folder and send this message:

```
Read BRIEF.md in full, then look at every image in refs/. Build the site exactly as BRIEF.md specifies, starting at section 1. Do not ask me questions. Follow section 11 for the build order and the self-review loop, and do not stop until its definition of done is met.
```

6. When the first build is done, send this once or twice. One pass rarely reaches award level:

```
Run the review loop from section 11 again at 1440x900 and 390x844. List the ten weakest moments against the refs and the storyboard, worst first, then fix all ten. Add nothing new.
```

### Confirm these before you run it

These are choices I made for you. Change the wording in the sections named if any is wrong.

| Assumed | Why | Where to change |
| --- | --- | --- |
| The site stars the hinged-lid form | The lid opening is the main animation. You have not picked a launch form. | Sections 2, 6, 7 |
| The lid engraving reads LOOK WITHIN | It was my suggestion in the compass chat. You have not confirmed it. | Sections 2, 6, 7 |
| Sizes 35 mm and 40 mm; finishes matte black, brushed silver, gunmetal | The options from the compass concept | Sections 2, 7, 8 |
| The call to action is a waitlist, with no price shown | No price or date is set | Sections 7, 8 |
| Waitlist endpoint, contact email and social links are empty | I do not have them. Empty ones are simply not shown. | `src/config.ts` after the build |

No prompt can guarantee an award. Awwwards jurors score Design 40%, Usability 30%, Creativity 20% and Content 10% ([Awwwards evaluation system](https://awwwards.com/about-evaluation)), and this brief is built around those weights.

## 1. Mission and how the site is judged

You are the art director and lead creative developer for a one-page product site for the GUIDE Compass. The target is Awwwards Site of the Day standard.

Jurors score four things. Build to all four, in this order of weight:

- **Design, 40%.** Every layout, size, colour and timing is specified below. Nothing may look like a template.
- **Usability, 30%.** The site must be fast, obvious to navigate and smooth on a mid-range phone. A beautiful site that stutters loses.
- **Creativity, 20%.** One idea, carried through every screen (section 2). Not ten unrelated effects.
- **Content, 10%.** Only the copy written in this brief. Short, exact, no filler.

The Developer award looks at semantics and SEO, animations and transitions, accessibility, load performance, responsive design and markup. Sections 9 and 11 set those bars.

Rules of engagement:

- This brief is the complete specification. Do not ask questions.
- Where the brief gives a number, use that number.
- Where the brief is silent, choose the option closest to the reference images and write the choice in `DECISIONS.md` with one line of reasoning.
- Do not add sections, features, copy or effects that are not listed here.
- You must look at screenshots of your own output before you call anything done (section 11).

## 2. The idea and the product

**The idea in one sentence:** every compass tells you where to go; this one is empty, because the direction is you.

The site makes that literal with one device, the red dot:

- The Compass has no needle and no markings. The only thing on its dial is one red enamel dot.
- The visitor's cursor is that same red dot. From the first frame to the last, the visitor is the dot.
- Every colour change between scenes is a circle growing out of the dot or collapsing back into it. There are no fades, slides or wipes.
- In the last scene the cursor dot snaps onto the Compass's dot and the two become one, under the words YOU ARE HERE.

Red appears nowhere else on the site.

**Product facts. These must never be wrong:**

- **What it is:** the GUIDE Compass, a wearable compass pendant and a GUIDE collectible. It hangs on a chain at the chest.
- **Dial:** empty. No N, S, E or W. No degree ticks. No needle. No hands. No logo. A quiet grey, lighter at the centre and darker toward the edge.
- **Dot:** one glossy red enamel dome at the exact centre of the dial.
- **Form shown:** a hinged lid, like a pocket watch. Closed, it is a plain metal disc. Open, the inside of the lid is engraved LOOK WITHIN.
- **Other form:** an open-face version with no lid exists. It is named in one card only and is never modelled.
- **Back:** engraved with the GUIDE wordmark.
- **Top:** a fluted crown and a ring (the bow), as on a pocket watch. The chain passes through the ring.
- **Chain:** fine steel with an aged finish. The chain carries the feeling of age; the Compass itself stays clean.
- **Sizes:** 35 mm and 40 mm diameter.
- **Finishes:** matte black, brushed silver, gunmetal.
- **Unknown, so never stated:** price, release date, stock, materials beyond those above, reviews, press.

## 3. References

Three images are in `refs/`. Take layout, typography and motion language from them. Never reproduce their photos, products, brand names, logos or words, and never ship the files.

**REF-A, `ref-a-product-hero.jpg` (a product hero on a laptop screen).** Take:

- One product as the single hero object, sitting right of centre.
- A giant headline broken into three short stacked lines, each starting at a different horizontal position, physically interleaved with the product: some letters pass behind it and some in front.
- One small serif-italic tagline at the right, level with the middle of the product.
- The bottom row of interface: a tiny two-line label at the left; a counter like `1/4` with pill-shaped pagination at the centre; a tiny two-line label and a pill button with an arrow at the right.

Do not take the teal colour, the curtains, the hands or the multi-coloured letters.

**REF-B, `ref-b-black-wordmark.png` (a black page with a name across the top).** Take:

- A near-black field that is about 70% empty.
- A heavy condensed grotesque word that spans the full viewport width and is cropped by the viewport edge.
- One row of micro-labels: `INFO:` with three short lines at the left, `NAV.:` with inline links at the centre, `©2026` at the right. All capitals, about 11 px.
- A small centred object alone in the lower half.

Do not take the name, the monogram or the portrait.

**REF-C, `ref-c-light-cards.png` (a light page with a split heading and a row of cards).** Take:

- An off-white field with near-black type.
- A heavy grotesque headline whose letters drift apart in uneven clumps as it animates.
- A centred two-line serif sentence with a few words in italic.
- One horizontal row of cards of mixed widths and heights, centred on a shared midline, mixing image cards with flat text cards that hold a pill button.
- A counter like `1/2` with pill pagination under the row.

Do not take the photographs or the words.

**Where each reference is used:** the hero is REF-A's composition in REF-B's palette, with REF-B's micro-label row. The Object scene is REF-C. The preloader and footer use REF-B's full-width word.

## 4. Stack and project setup

- **Build:** Vite and TypeScript in strict mode. No UI framework. Two pages: `index.html` and `404.html`.
- **3D:** `three`, used directly. No React Three Fiber, no model files, no downloaded textures or HDRIs.
- **Motion:** `gsap` with ScrollTrigger and SplitText. `lenis` for smooth scrolling.
- **Fonts:** self-hosted from `@fontsource` packages: Anton, Instrument Serif (regular and italic), Outfit (variable). WOFF2, Latin subset only.
- **CSS:** plain CSS with custom properties, one file per scene. No Tailwind, no component library, no icon library.
- **Dev tools:** Playwright for screenshots, Lighthouse for audits.
- **Versions:** install the latest stable release of each package and read its current documentation before using it. If the installed types disagree with what you remember, the installed types win. If SplitText is not in the installed `gsap`, write a small splitter instead (lines, then words, then characters; `aria-label` on the parent, `aria-hidden` on the pieces).
- **No runtime requests to other origins:** no CDN, no font link, no analytics, no embeds. Everything ships in the bundle.
- **Copy lives in HTML.** Every word on the site is static markup in `index.html`. JavaScript only animates it.

```
index.html   404.html   BRIEF.md   DECISIONS.md   REVIEW.md   README.md
brand/guide-logo.svg        supplied; may be missing
refs/                       reference images; never imported, never shipped
public/  favicon.svg  og.jpg  posters/
scripts/ shots.mjs  posters.mjs
src/
  main.ts   config.ts
  styles/  tokens.css  base.css  one file per scene
  gl/      stage.ts  compass.ts  chain.ts  materials.ts  studio.ts  quality.ts
  scenes/  s0-preloader.ts  s1-hero.ts  s2-open.ts  s3-empty.ts  s4-dot.ts
           s5-object.ts  s6-time.ts  s7-finishes.ts  s8-reserve.ts
  ui/      cursor.ts  nav.ts  pager.ts  pill.ts  split.ts  theme.ts
```

npm scripts: `dev`, `build`, `preview`, `shots`, `posters`, `audit`.

`src/config.ts` exports five strings, all empty by default: `WAITLIST_ENDPOINT`, `CONTACT_EMAIL`, `INSTAGRAM_URL`, `X_URL`, `SITE_URL`. Rules:

- A link whose value is empty is not rendered.
- If `WAITLIST_ENDPOINT` is set, the form posts JSON `{ email }` to it.
- If it is empty and `CONTACT_EMAIL` is set, the button becomes a `mailto:` link.
- If both are empty, the button is disabled and reads OPENING SOON.
- Never show a success state unless a request actually succeeded.

## 5. Design system

### Colour

| Token | Hex | Used for |
| --- | --- | --- |
| `--black` | `#050505` | Default page field |
| `--bone` | `#ECE8DF` | Text on black; the field of The Object scene |
| `--ink` | `#0B0B0C` | Text on bone; background of card images |
| `--mute` | `#8A8A86` | Micro-label prefixes on black |
| `--mute-on-bone` | `#5E5D5A` | Micro-label prefixes on bone |
| `--line` | `rgba(236,232,223,0.16)` | Hairlines on black |
| `--card-grey` | `#C9C5BC` | Flat text card in The Object scene |
| `--red` | `#D4121A` | The dot. See the rule below. |
| `--dial-light` | `#96989B` | Dial centre |
| `--dial-dark` | `#47494C` | Dial edge |
| `--finish-black` | `#1F1F21` | Matte black case |
| `--finish-silver` | `#CFCFCD` | Brushed silver case |
| `--finish-gunmetal` | `#71747A` | Gunmetal case |

**The red rule.** `--red` may be used by exactly four things: the cursor dot, the enamel dot in 3D, the full-screen red moment in scene S4, and the favicon. Never for text, borders, hovers, underlines or form errors.

**Interface theme.** The fixed interface (top row, bottom row) takes its colour from a `data-theme` attribute that each scene sets: `dark` gives bone text, `light` gives ink text, `red` gives pure white `#FFFFFF` text. Do not use blend modes for this.

### Type

| Role | Family | Size | Details |
| --- | --- | --- | --- |
| Display XL: hero lines | Anton 400 | `clamp(96px, 17vw, 330px)` | Uppercase, line-height 0.82, letter-spacing -0.01em |
| Display L: scene headings | Anton 400 | `clamp(64px, 9.5vw, 180px)` | Uppercase, line-height 0.86 |
| Accent: taglines and scene sentences | Instrument Serif | `clamp(22px, 2.3vw, 40px)` | Sentence case, line-height 1.1. Italic only on the phrase marked in italics in this brief. |
| Body | Outfit 400 | `clamp(15px, 1.05vw, 18px)` | Line-height 1.45, max width 46ch |
| Micro-label | Outfit 500 | 11px; 10px under 480px wide | Uppercase, letter-spacing 0.06em, line-height 1.25 |
| Button label | Outfit 500 | 12px | Uppercase, letter-spacing 0.06em |

**Full-width word rule (REF-B).** Where a word must span the viewport (TIME, the footer logo), measure it and set its font size in JavaScript so its width equals the viewport width minus both margins. Refit on resize.

### Grid

Twelve columns. Margin `clamp(16px, 2.2vw, 40px)`. Gutter `clamp(12px, 1.25vw, 24px)`. The fixed top row sits one margin from the top edge; the fixed bottom row sits one margin from the bottom edge.

### Components

- **Micro-label pair.** A prefix in the mute colour (`INFO:`, `NAV.:`) followed by text in the theme colour.
- **Pill button (REF-A).** Height 34px, padding 0 6px 0 14px, radius 999px, 1px border in the current colour. Label, then an inset capsule 28 by 22px filled with the current colour, holding an arrow in the opposite colour. Hover: a circle of the current colour grows from the point where the pointer entered until it fills the pill (0.45s), and the label inverts. Focus-visible: 2px outline, 3px offset.
- **Pager (REF-A, REF-C).** Counter such as `1/8` in micro-label, then eight marks. Inactive mark: 9px circle with a 1px outline. Active mark: a filled pill 26 by 9px. The width change takes 0.5s. Each mark is a button that scrolls to its scene, with `aria-label` set to the scene name and `aria-current` on the active one.
- **Cursor.** A solid 14px `--red` circle that follows the pointer with a lerp of 0.18. Over a link or button it shrinks to 6px and a 44px ring with a 1px line in the theme colour grows around it. On press it scales to 0.8. It exists only when the device matches `(hover: hover) and (pointer: fine)`; set `cursor: none` on the page only after the custom cursor has initialised. It hides when the pointer leaves the window.
- **Grain.** One fixed full-screen layer of static SVG noise (`feTurbulence`), opacity 0.06, `pointer-events: none`, above everything except the cursor. It is not animated.
- **Selection and scrollbar.** Selection: bone background, black text. Scrollbar: 6px, bone thumb at 40% opacity on a transparent track; hidden on touch devices.

## 6. The 3D Compass

Build the Compass in code with Three.js geometry. One unit is one millimetre. The origin is the centre of the dial face; the dial faces +Z; the bow is at +Y. Model the 40 mm size. The 35 mm size is the same group at scale 0.875.

### Parts

| Part | Geometry | Dimensions in mm | Surface |
| --- | --- | --- | --- |
| Case body | Lathe, 96 segments, pebble-rounded edge | Diameter 40, thickness 8.5, edge radius 3.2 | Finish material |
| Bezel | Lathe ring with a 30 degree polished chamfer | Outer 38.4, inner 35.2, height 1.0 | Finish material, roughness reduced by 0.1 |
| Dial | Flat disc, recessed 2.2 below the bezel top | Diameter 35 | Canvas texture: radial gradient from `--dial-light` at the centre to `--dial-dark` at the edge, plus 720 one-pixel radial strokes at 4% alpha for a sunray brush. Metalness 0.6, roughness 0.5. No text, no marks. |
| Dot | Spherical cap at dial centre | Diameter 4.2, height 1.3 | Physical material: `--red`, metalness 0, roughness 0.08, clearcoat 1, clearcoat roughness 0.03 |
| Crystal | Thin spherical cap over the dial | Diameter 35.2, dome height 1.5 | Physical material: transmission 1, IOR 1.5, thickness 1, roughness 0. Low tier: plain transparent at opacity 0.12. |
| Lid | Lathe disc with a slight dome | Diameter 39.6, thickness 1.6, dome 0.8 | Finish material outside and inside |
| Hinge | Three short cylinders at 9 o'clock, axis parallel to Y | Diameter 1.6, total length 7 | Finish material |
| Lid engraving | Bump map from a canvas | LOOK WITHIN in Anton, cap height 2.6, letter-spacing 0.3em, centred on the inside face, upright when the lid is open | Reads as cut 0.15 deep |
| Crown | Cylinder with 28 flutes at 12 o'clock | Diameter 5.2, height 3.6 | Finish material |
| Bow | Torus above the crown, lying in the XY plane | Outer diameter 9.5, tube 1.2 | Finish material |
| Back engraving | Bump map from a canvas | `brand/guide-logo.svg` rasterised at 22 wide, centred. If the file is missing, the word GUIDE in Anton. | Reads as cut 0.15 deep |
| Jump ring | Torus through the bow | Outer diameter 5, tube 0.7 | Chain material |
| Chain | One InstancedMesh of oval torus links, every second link turned 90 degrees about the chain axis | Link 2.6 by 1.7, wire 0.45, pitch 1.9 | Chain material |

**Lid motion.** The lid rotates about the hinge axis from 0 degrees (closed) to 150 degrees (open). Open, it lies to the left of the case with its inside face turned toward the camera, so the engraving reads.

**Chain layouts.** Pendant layout: two strands rise from the jump ring in a narrow V along a Catmull-Rom curve and leave the top of the frame about 70 apart. Scene S6 uses a second instance laid along X, 260 long, with 6 of sag.

### Materials

| Finish | Colour | Metalness | Roughness | Chain colour |
| --- | --- | --- | --- | --- |
| Matte black | `#1F1F21` | 0.9 | 0.55 | `#3A3A3C` |
| Brushed silver | `#CFCFCD` | 1.0 | 0.28 | `#7A7873` |
| Gunmetal | `#71747A` | 1.0 | 0.36 | `#7A7873` |

Chain material: metalness 1, roughness 0.5, with each link's lightness varied by up to 6% so the links look unevenly worn.

### Light

No HDRI file. Build a small studio in code, a black box holding emissive rectangles, and bake it with `PMREMGenerator` into `scene.environment`:

- Key softbox: 400 by 300, white, at (-300, 350, 300), intensity 6.
- Strip light: 60 by 600, vertical, at (350, 0, -150), intensity 9. This draws the long highlight down the case edge.
- Fill card: 500 by 500, at (0, -300, 300), intensity 0.6.

Add one DirectionalLight from (-120, 200, 300) at intensity 1.2 so the red dome always carries one small sharp highlight. No shadows.

### Rendering

- One renderer and one canvas: fixed, full viewport, transparent background, placed between a back layer of DOM text and a front layer of DOM text.
- Camera: perspective, field of view 28 degrees.
- Output sRGB, ACES filmic tone mapping, exposure 1.0, antialiasing on. Pixel ratio capped at 2, and at 1.5 on touch devices.
- Render on demand: only when scroll progress, the pointer or an idle animation changed something. Stop completely while scene S5 is on screen and while the tab is hidden.
- Idle life (scenes S1, S7, S8): a pendulum sway about the bow of plus or minus 2.2 degrees with a 6.5 second period, plus pointer parallax of up to 7 degrees on X and Y with a lerp of 0.06. The chain follows the bow.
- Quality tier: average the frame time over the first 40 frames. Above 22 ms, switch to low: pixel ratio 1, crystal without transmission, link geometry at 5 by 8 segments, grain off.
- Card images for scene S5 and all poster images are captured from this same model, so every picture of the Compass on the site matches.

**AI note.** A model asked for a compass adds a needle, cardinal letters and degree ticks by habit. This dial has none. Check every render for them.

## 7. Storyboard

The page is nine scenes, S0 to S8. Each scene is written in the same six slots (Movement, Start, Speed, Framing, End, Time) plus an AI note that names the mistake to avoid.

Shared rules:

- Scroll-driven scenes are ScrollTrigger pins with `scrub: 0.8`. They play backwards exactly as they play forwards.
- Unless a scene says otherwise, the first 8% and last 8% of its scroll are a hold in which nothing moves.
- Screen positions are percentages of the viewport, x from the left and y from the top, and refer to the centre of the dial.
- Layouts below are for desktop, 1024px and wider. Section 9 gives the phone layout.
- Scene lengths: S1 100vh, S2 200vh, S3 250vh, S4 200vh, S5 300vh, S6 200vh, S7 100vh, S8 100vh plus the footer.

### S0. Preloader (time-based, black)

- **Layout:** black field. One 14px red dot at the exact centre. Counter `000` at bottom left and `GUIDE COMPASS` at bottom right, both micro-label.
- **Movement:** none.
- **Start:** the dot scales from 0 to 1 in 0.4s with a slight overshoot.
- **Speed:** the counter runs to 100 on real progress (fonts ready, 3D scene built, first frame drawn). It never finishes in under 1.6s. A failsafe finishes it at 4s.
- **Framing:** the dot does not move while loading.
- **End:** at 100 the counter and label fade in 0.3s. The dot travels to the pointer's position in 0.6s and becomes the cursor. On touch devices it shrinks to nothing.
- **Time:** real time. Page scroll is locked until the end.
- **AI note:** no spinner, no progress bar, no logo animation, no word "loading".

### S1. Hero (100vh, not pinned, theme dark)

- **Layout, top row (REF-B):** columns 1 to 3: `INFO:` then three lines, `A COMPASS WITH NOTHING ON IT.` / `ONE RED DOT.` / `WORN AT THE CHEST.` Columns 6 to 9: `NAV.:` then links `OBJECT`, `TIME`, `FINISHES (3)`, `RESERVE`. Column 12, right-aligned: `©2026`.
- **Layout, headline (REF-A):** one `h1` with the accessible name "Look within", drawn as three Display XL lines in bone. `LOOK` starts at column 4 with its top at y 14%. `WITH` starts at column 2, directly below. `IN` starts at column 6, directly below that.
- **Layout, Compass:** lid closed. Dial centre at x 50%, y 58%. Height from the top of the bow to the bottom of the case is 44% of the viewport height. Turned -18 degrees about Y and 6 degrees about X so the edge thickness shows. The chain rises out of the top of the frame.
- **Layout, depth (REF-A):** the back text layer, under the canvas, holds all three lines filled bone. The front text layer, over the canvas, holds only `WITH` in the identical position, with a transparent fill and a 1.5px bone stroke, `aria-hidden`. Result: the chain crosses in front of `LOOK`, `WITH` crosses the case as an outline, and `IN` sits partly behind the lower case. Confirm all three in screenshots at 1440 by 900 and 1920 by 1080; move a line by at most one column to make them true.
- **Layout, tagline (REF-A):** Accent type at x 78%, y 42%. Line one "No north." Line two in italic: "No needle."
- **Layout, bottom row (REF-A):** left: `THE GUIDE COMPASS` over `SCROLL TO OPEN ↓`. Centre: the pager, reading `1/8`. Right: `SIZES` over `35 · 40 MM`, then the pill button `RESERVE →`.
- **Movement:** locked static camera.
- **Start:** after S0. Headline characters rise from behind their line masks (y 110% to 0, rotation 4 degrees to 0), 1.0s each, 0.03s stagger, expo out. The Compass lowers into frame on its chain from 120 above its rest position in 1.6s and settles with two decaying swings of 5 and 2 degrees. Micro-labels fade in 0.4s later.
- **Speed:** the intro takes 2.2s in total, then the scene idles.
- **Framing:** the Compass stays at 50%, 58%. Only idle sway and pointer parallax move it.
- **End:** on scroll the three lines drift up at different rates (`LOOK` 8vh, `WITH` 14vh, `IN` 20vh over the scene) and are gone by 60% of the scene.
- **Time:** real time. No slow motion.
- **AI note:** the lid is closed here. The dial and its dot are not visible yet. The only red on screen is the cursor.

### S2. Open (pinned 200vh, theme dark)

- **Movement:** an arc and a dolly in. The Compass turns from -18 degrees to face-on while the camera moves closer and the lid swings open.
- **Start:** the hero frame, held for the first 8%.
- **Speed:** camera on `power2.inOut` from 8% to 92%. The lid opens from 0 to 150 degrees between 30% and 75% on `power3.out`, so it gives, then eases.
- **Framing:** the dial centre moves from 50%, 58% to 60%, 52% during the first 30% and stays there. At the end the case diameter is 50% of the viewport height and the open lid lies to its left, fully in frame.
- **End:** face-on, lid open, LOOK WITHIN readable inside the lid. Between 75% and 92% one highlight sweeps once across the engraving. Hold.
- **Time:** scrubbed by scroll.
- **Copy:** Accent type at bottom left, columns 1 to 5. At 10%: "Every compass tells you where to go." At 55% its characters drop away and are replaced by: "This one *doesn't.*"
- **AI note:** the dial that is revealed is empty and still. No needle swings into view. Nothing on the dial rotates or glows.

### S3. Empty (pinned 250vh, theme dark)

- **Movement:** a push in to macro, tilting until the camera looks straight down at the dial.
- **Start:** the end frame of S2, held for 8%.
- **Speed:** steady and continuous on `power1.inOut`. One unbroken move.
- **Framing:** the red dot reaches x 50%, y 50% by 20% and never leaves it. The lid and bezel leave the frame. By 40% the dial's diameter is 1.15 times the viewport diagonal, so the screen is a field of brushed grey with the dot at its centre.
- **Ghost marks:** between 40% and 50%, the parts of an ordinary compass fade onto the screen as an SVG overlay centred on the dot, in bone at 22% opacity: the letters N, E, S, W in Anton on a ring whose radius is 36% of the shorter viewport side, 60 tick marks on a ring at 42%, and one thin needle through the dot. Between 50% and 85% they are removed one at a time: W, E, S, N, then the ticks erased clockwise, then the needle, which shrinks into the dot.
- **Strike list:** at the right, columns 10 to 12, a list in Outfit 500 at 14px, uppercase: WEST, EAST, SOUTH, NORTH, DEGREES, NEEDLE. A line draws through each word at the moment its mark disappears.
- **End:** nothing on screen but the grey field and the dot. Centred under the dot, in Accent type: "We took everything off the dial. *What's left is you.*" Hold.
- **Time:** scrubbed by scroll.
- **AI note:** the ghost marks are the only compass markings anywhere on the site. They are an overlay at 22% opacity, never part of the 3D model, and all of them are gone by 85%. They never appear in posters, card images, the favicon or the share image.

### S4. The dot (pinned 200vh, theme dark, then red, then light)

- **Movement:** a straight push into the red dot until red fills the screen, then the red collapses to the cursor.
- **Start:** already moving on the first frame. S3's push continues with no hold; S3 and S4 read as one move.
- **Speed:** accelerating on `power2.in` from 0% to 40%. Hold from 40% to 65%. Collapse on `power3.inOut` from 65% to 100%.
- **Framing:** the dot stays centred. At 40% red covers the whole viewport.
- **Handoff:** at 40%, when the frame is solid red, replace the 3D view with a full-screen DOM circle of the same red (`clip-path: circle()`) and stop rendering 3D. The stitch happens inside the solid red frame, where it cannot be seen.
- **Copy:** from 40% to 65%, centred, Display L in white, three lines: `YOU ARE` / `THE POINT` / `OF REFERENCE`. Characters rise in and drop out. Theme is `red` for this span.
- **End:** from 65% the red circle shrinks toward the pointer's position (the viewport centre on touch) and uncovers the bone field of S5 beneath it. At 100% the circle is 14px: it is the cursor again. Theme becomes `light`.
- **Time:** scrubbed by scroll.
- **AI note:** the red is flat `#D4121A` edge to edge. No gradient, glow, vignette, texture or shading on it.

### S5. The object (pinned 300vh, theme light, REF-C)

- **Layout:** bone field, ink type. The 3D canvas is hidden and its render loop stopped.
- **Layout, headline:** `THE OBJECT` in Display L, centred, at y 16%. As the scene enters, its letters drift apart into three clumps, `TH`, `E OB`, `JECT`, with 0.35em gaps opening over the first 20% of the scroll. They close again over the last 15%.
- **Layout, sentence:** Accent type, centred at y 30%, at most 34 characters a line: "Seven parts and *nothing extra.*" Second line: "Drag to look closer."
- **Layout, card row:** nine cards on a shared midline at y 62%, 20px apart, radius 10px, in this order and size in px at 1440 wide (scale with viewport width below 1280):

| # | Card | Size | Content |
| --- | --- | --- | --- |
| 1 | Image | 300 by 400 | DIAL: straight down, the dial fills the frame |
| 2 | Text, `--card-grey` fill | 240 by 240 | `TWO FORMS` in Display type at 44px, then "Hinged lid or open face." |
| 3 | Image | 260 by 340 | DOT: macro on the red dome at a raking 30 degrees |
| 4 | Image | 340 by 440 | CRYSTAL: side-on, showing the dome in profile |
| 5 | Image | 300 by 300 | CASE: three-quarter view, lid closed |
| 6 | Text, 1px ink outline, no fill | 220 by 260 | `FIND YOUR SIZE` at 44px, then the pill button `35 · 40 MM ↗`, which scrolls to S7 |
| 7 | Image | 260 by 380 | CROWN AND BOW: macro from front and above |
| 8 | Image | 380 by 300 | CHAIN: macro, links running diagonally |
| 9 | Image | 300 by 400 | ENGRAVING: the inside of the lid in raking light |

- **Card images:** captured once at load from the live 3D model, at twice the card size, on an `--ink` background, through the one existing renderer. Never create a second WebGL context. Under each image card: a micro-label such as `01 — DIAL` and its caption from section 8 in Body type, at most 30 characters a line.
- **Movement:** a horizontal truck. The row travels right to left as the page scrolls.
- **Start:** the left edge of card 1 at x 55%.
- **Speed:** linear with scroll, no easing. The row can also be dragged, with inertia.
- **Framing:** headline and sentence stay fixed. Only the row moves. Odd and even cards drift 1.5% apart vertically as they cross the screen.
- **End:** the right edge of card 9 at x 45%. Hold.
- **Time:** scrubbed by scroll. A text counter under the row, such as `3/7`, names the image card nearest the centre.
- **Hover:** the image scales to 1.04 inside its mask over 0.6s. The cursor ring shows the word `DRAG`.
- **AI note:** no carousel library, no arrows, no autoplay, no infinite loop, no card shadows.

### S6. Time (pinned 200vh, theme dark)

- **Transition in:** during the first 12%, a black circle grows from the pointer's position until it covers the bone field. 3D rendering resumes.
- **Layout:** the word `TIME` in Anton, bone, fitted to the full viewport width (REF-B rule), vertically centred. The horizontal chain runs across the screen on the same midline. `T` and `M` are on the back text layer; `I` and `E` are on the front text layer. So the chain passes in front of `T` and `M` and behind `I` and `E`.
- **Movement:** a side tracking shot. The camera trucks left to right along the chain at macro distance.
- **Start:** locked on the left end of the chain, held until 20%.
- **Speed:** constant from 20% to 80%, then decelerating on `power2.out` to 92%.
- **Framing:** the chain stays on the horizontal midline. One link is 9% of the viewport height tall.
- **End:** the camera arrives at the bow and crown. The closed Compass has entered from the right and rests at x 70%, y 50%. Hold.
- **Copy:** bottom left, columns 1 to 5. Accent type: "The compass stays quiet. *The chain carries the years.*" Under it in Body type: "Fine steel with an aged finish. Dark where the links touch, worn bright at the edges."
- **Time:** scrubbed by scroll.
- **AI note:** links are rigid and interlocked. They never stretch, melt, float apart or pass through each other.

### S7. Finishes (100vh, not pinned, theme dark)

- **Layout, Compass:** lid open, face-on with a -12 degree turn about Y. Dial centre at x 58%, y 54%. Case diameter 40% of the viewport height. It arrives from its S6 pose, with the lid opening, scrubbed over this scene's entrance.
- **Layout, headline:** Display L, two lines from column 1 with the top at y 12%: `THREE FINISHES.` / `TWO SIZES.` It is on the back text layer; the bow and chain pass in front of it. That overlap is intended.
- **Layout, left, columns 1 to 2, y 56% to 76%:** three pill buttons stacked 10px apart: `MATTE BLACK`, `BRUSHED SILVER`, `GUNMETAL`, with `aria-pressed`. The active finish's line from section 8 shows under the stack in Body type.
- **Layout, right, columns 11 to 12:** a two-option size toggle `35 MM` / `40 MM`; a 1px vertical ruler beside the case, exactly as tall as the case, with end ticks and a live number; and the pill button `FLIP ↻`.
- **Movement, on a finish change:** a spin through edge-on. The Compass turns 90 degrees about Y to edge-on, the materials swap at that frame, and it turns 90 degrees back.
- **Start:** locked frame. Defaults: matte black, 40 mm, front.
- **Speed:** 0.9s in total on `power3.inOut`. Input is ignored while it turns.
- **Framing:** the dial centre stays fixed. The chain follows the bow.
- **End:** it settles face-on and holds. `FLIP` turns it 180 degrees in 1.1s to show the back engraving, and the label becomes `FRONT ↻`. The size toggle scales the Compass between 1 and 0.875 in 0.6s; the ruler shortens with it and the number counts between 40 and 35.
- **Time:** real time, triggered by the visitor.
- **AI note:** finishes swap, they do not blend through other colours. The dial and the red dot are identical in all three finishes.

### S8. Reserve and footer (100vh plus footer, theme dark)

- **Layout, Compass:** lid open, perfectly face-on. Dial centre at x 56%, y 40%. Case diameter 34% of the viewport height.
- **Layout, text:** centred at y 68%. Before alignment, Accent type: "Bring the dot home." After alignment, an `h2` in Display L: `YOU ARE HERE.`
- **Layout, form:** centred under the text. A visible label for screen readers; an email field with only a 1px bone underline and the placeholder `EMAIL ADDRESS`; the pill button `RESERVE YOURS →`. Under it in micro-label: `ONE EMAIL WHEN THE COMPASS IS READY. NOTHING ELSE.`
- **Movement:** locked static shot.
- **Start:** a held frame.
- **Speed:** idle sway reduced to 1 degree.
- **Framing:** fixed.
- **Interaction:** within 120px of the enamel dot's screen position the cursor is pulled toward it. Within 30px it locks on and scales to exactly the dot's on-screen diameter, so the two dots are one. At that moment the dome's highlight flashes once (0.3s), one thin bone ring expands from the dot across the dial and fades (0.9s), "Bring the dot home." drops out and `YOU ARE HERE.` rises in. The cursor releases when the pointer moves more than 160px away. On touch, tapping the Compass plays the same sequence.
- **End:** the aligned state holds while the pointer stays.
- **Time:** real time.
- **Footer (REF-B):** a block 60vh tall. One micro-label row: `©2026 GUIDE` at the left; `INSTAGRAM`, `X`, `EMAIL` at the centre (only those with a value in config); `BACK TO TOP ↑` at the right. Under it the GUIDE logo, scaled to the full viewport width minus the margins, with its bottom 12% cropped by the end of the page.
- **AI note:** the form works at all times. It is never hidden behind, or enabled by, the alignment.

## 8. Remaining copy

Scene copy is in the storyboard. This is everything else. Use it word for word and write nothing more.

**Card captions (S5):**

| Label | Caption |
| --- | --- |
| `01 — DIAL` | An empty grey face. Lighter at the centre, darker at the edge, so the eye is pulled inward. |
| `02 — DOT` | A dome of glossy red enamel. The only colour on the piece. |
| `03 — CRYSTAL` | A domed crystal brings the dial close, so the dot seems to float. |
| `04 — CASE` | Rounded, with a slim bezel and a gently domed back. It sits flat against the chest. |
| `05 — CROWN AND BOW` | Borrowed from the pocket watch. Where the chain begins. |
| `06 — CHAIN` | Fine steel, aged on purpose. |
| `07 — ENGRAVING` | GUIDE on the back. LOOK WITHIN inside the lid. |

**Finish lines (S7):**

- Matte black: "The red dot hits hardest here."
- Brushed silver: "The classic. Closest to an heirloom."
- Gunmetal: "Between the two. Darker than steel, softer than black."

**Form states (S8), shown in micro-label in an `aria-live="polite"` region:**

- Sending: the button label reads `SENDING`.
- Success: `YOU'RE ON THE LIST.`
- Invalid address: `CHECK THE EMAIL ADDRESS.`
- Request failed: `THAT DIDN'T SEND. TRY AGAIN.`

**Page metadata:**

- Title: `GUIDE Compass — Look Within`
- Description: `A compass with no north and no needle. One red dot, worn at the chest. Look within.`
- Share image `og.jpg`, 1200 by 630: the end frame of S2 on black, no text.
- Favicon: a red dot on black, as SVG. `theme-color` `#050505`.
- Section anchors: `#object` (S5), `#time` (S6), `#finishes` (S7), `#reserve` (S8).

**404 page:** black. Display XL: `NO NORTH HERE.` Then the pill button `BACK TO THE COMPASS →`.

**Copy rules:** no exclamation marks, no emoji, no questions, and none of these words: discover, unleash, elevate, journey, experience, premium, luxury. No invented specifications.

## 9. Motion, responsive, accessibility, performance

### Motion rules

- **Scrolling:** Lenis with a lerp of 0.09 on pointer devices; native scrolling on touch. Lenis drives ScrollTrigger from the GSAP ticker, with lag smoothing off.
- **Eases:** reveals `expo.out`; exits `power2.in`; camera `power2.inOut`; small interface changes 0.25s on `power2.out`.
- **Text reveals:** split only after `document.fonts.ready`. Lines are masked with hidden overflow; characters start at y 110%; 0.03s stagger; 1.0s each.
- **Colour changes:** always a `clip-path` circle growing from, or shrinking to, the dot or the pointer. When time-based, 0.9s on `power3.inOut`.
- **Magnetism:** pill buttons pull toward the pointer within 60px, by at most 8px.
- **State:** scrolling backwards restores every state exactly: cursor, theme, lid angle, ghost marks, strike list.
- **Resize and rotation:** debounce 150ms, then rebuild the ScrollTriggers and refit the full-width words.
- **Never:** sound, autoplaying video, a cookie banner, forced snapping between scenes, or `preventDefault` on wheel or touch events.

### Phone layout (under 640px wide)

- **Top row:** `GUIDE COMPASS` at the left and a pill button `MENU` at the right. The menu opens as a black circle growing from the pill and lists the four links in Display L. Escape or the same pill closes it.
- **Hero:** Display XL at 30vw. `LOOK` left-aligned with its top at y 16%, `WITH` right-aligned, `IN` left-aligned. Dial centre at x 50%, y 56%; object height 38% of the viewport height. Tagline centred at y 82%. Bottom row: pager at the centre, `RESERVE →` at the right; the left label is hidden.
- **Pins:** every pinned scene is 70% of its desktop length.
- **S2:** final case diameter is 46% of the viewport width, with the pair of lid and case centred.
- **S3:** the strike list moves to the bottom left, in two columns.
- **S5:** a native horizontal scroller with centre scroll-snap. The widest card is 72vw.
- **S7:** the Compass sits at y 38%. The finish pills form one row under it, with the size toggle and `FLIP` in a second row.
- **Touch:** in S1 and S7 a horizontal one-finger drag on the Compass turns it by up to 25 degrees and it springs back. Vertical swipes always scroll the page. Every tap target is at least 44px.
- Between 640 and 1023px, use the desktop layout with Display XL at 15vw.

### Accessibility

- Semantic structure: `header`, `nav`, `main`, one `section` per scene with `aria-labelledby`, `footer`. One `h1`; one `h2` per scene. The canvas and every decorative duplicate of text are `aria-hidden`.
- A "Skip to content" link is the first focusable element.
- Everything is reachable by keyboard in visual order, with a visible focus ring. The pager, finish pills, size toggle and flip button all work from the keyboard.
- `prefers-reduced-motion`: no Lenis, pins, scrub, parallax, magnetism or custom cursor. Each scene becomes a normal full-height section showing its end-state poster from `public/posters/` and its copy, with 0.3s opacity fades only.
- No WebGL, or a lost context: the same poster layout, with no error on screen or in the console.
- JavaScript off: all copy and posters show in a plain vertical layout.
- Text under 24px has a contrast ratio of at least 4.5 to 1. The tokens in section 5 already pass.
- The email field has a label, `type="email"`, `autocomplete="email"` and a clear error message.

### Performance budgets

| Measure | Budget |
| --- | --- |
| Lighthouse, mobile preset | Performance 90 or more; Accessibility, Best Practices and SEO 100 |
| Largest Contentful Paint | Under 2.5s. The LCP element is the hero headline, not the canvas. |
| Cumulative Layout Shift | Under 0.02 |
| JavaScript before the 3D chunk | 120 KB gzipped or less |
| 3D chunk (three and scene code), loaded during the preloader | 220 KB gzipped or less |
| Total transfer on first load | 900 KB or less |
| Frame rate | 60 fps on a 2020 laptop; 40 fps or more on a mid-range Android phone in the low tier |

Preload the Anton and Outfit WOFF2 files and use `font-display: swap`. Dispose of GPU resources that are no longer needed. Pause all rendering when the tab is hidden.

## 10. Never do

- Never put a needle, hands, N, S, E, W, degree ticks, an arrow, a star, a globe or a map on the Compass, in an icon or anywhere else. The one exception is the ghost overlay in S3.
- Never use red outside the four uses in section 5.
- Never add gradients (the dial texture aside), glass blur, neon glow, bloom, text shadows, card shadows, or purple or blue tints.
- Never use stock photos, generated images, illustration, icon sets, emoji or placeholder text.
- Never invent a price, a date, a review, a press logo, a sales counter, a material or a guarantee.
- Never copy anything recognisable from the reference images.
- Never trap or hijack scrolling.
- Never let text overflow, collide or clip by accident at any width from 360 to 2560px. The only intended crops are the full-width words.
- Never ship a console error, a layout shift or a default browser focus ring.
- Never add a section, an effect or a line of copy that this brief does not list.

## 11. Build order, self-review and definition of done

Work in these phases. Commit after each one. Do not start a phase until the one before passes its check.

1. **Scaffold.** Vite, tokens, fonts, grid, and static HTML for all scenes with the final copy and no animation. Check: the page reads top to bottom at 390 and 1440px wide, and Lighthouse Accessibility is 100.
2. **Interface.** Top row, bottom row, pager, pill buttons, cursor, grain, themes, phone menu, form and its states.
3. **Compass.** Model, three finishes, both chain layouts, studio light, quality tiers. Check on a temporary turntable page: screenshot the front, three-quarter, back, lid open, and a macro of the dot; compare each with section 6; fix proportions and materials before going on. Delete the turntable page afterwards.
4. **Scenes.** S0 to S4, then S5 to S8, each wired to scroll as in section 7.
5. **Fallbacks.** Reduced motion, no WebGL, no JavaScript. `scripts/posters.mjs` captures each scene's end frame to `public/posters/` and writes `og.jpg`. Then the 404 page and metadata.
6. **Performance.** Meet every budget in section 9.
7. **Review loop, at least three rounds.** Run `npm run shots`: Playwright captures every scene at 0, 25, 50, 75 and 100% of its scroll, at 1440 by 900, 1920 by 1080 and 390 by 844, plus one reduced-motion pass. Open and look at every image yourself. For each one check:
   - the scene's six slots in section 7: position, size, timing state;
   - the matching reference image: scale of type, amount of empty space, alignment of the interface rows;
   - type that collides, clips or wraps badly;
   - red anywhere it is not allowed;
   - the Compass: empty dial, one dot, correct finish, rigid chain.

   Write every defect to `REVIEW.md` with the screenshot's file name, fix them all, and run the shots again. Stop only when a full round finds nothing. If headless Chromium gives no WebGL context, launch it with software GL flags; do not skip the 3D screenshots.
8. **Ship.** `npm run build` with no warnings. `npm run audit` meets the budgets. Write `README.md`: how to run, how to deploy as a static site (build command `npm run build`, output `dist`), and which `config.ts` values are still empty.

**Definition of done. Every line must be true:**

- [ ] All nine scenes match section 7 at 1440 by 900, 1920 by 1080 and 390 by 844.
- [ ] The dial is empty and carries one red dot in every image of the Compass.
- [ ] Red appears only in its four allowed uses.
- [ ] Scrolling to the end and back to the top leaves the site in its starting state.
- [ ] Reduced motion, no WebGL and no JavaScript each give a complete, readable page.
- [ ] Keyboard alone can reach the nav, change finish and size, flip the Compass and submit the form.
- [ ] Every budget in section 9 is met, with the Lighthouse report saved in the repository.
- [ ] The last review round in `REVIEW.md` lists zero defects.
- [ ] `DECISIONS.md` lists every choice this brief did not make.
