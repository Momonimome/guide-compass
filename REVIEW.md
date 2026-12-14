# Review log

Screenshots come from `npm run shots` (Playwright, headless Chrome with SwiftShader software GL). They are taken at 0/25/50/75/100% of each scene. File names are `shots/<viewport>-<scene>-<pct>.jpg`, plus `shots/static-<width>-<section>.jpg` for the still layout (earlier rounds called these `reduced-*`). Contact sheets were made with `scripts/sheet.mjs`. Every defect below was fixed, then the shots were run again.

## Round 1 — 1440×900, all scenes

| # | Screenshot | Defect | Fix |
| --- | --- | --- | --- |
| 1 | `1440x900-s1-000.jpg` | The S7 size ruler showed in the hero. | The ruler only shows while S7 is on screen (`s7-finishes.ts`). |
| 2 | `1440x900-s1-000.jpg` | The jump ring rendered white. It used the default chain material. | Added a `ring` material that follows the finish's chain colour. |
| 3 | `1440x900-s1-000.jpg` | The Compass was close to black on black. | Raised the studio environment intensity to 1.7. |
| 4 | `1440x900-s1-000.jpg` | `WITH` did not cross the case as in REF-B. | Moved it two grid steps right. |
| 5 | `1440x900-s1-000.jpg` | The `INFO:` block wrapped into the nav. | The top-row info spans columns 1–4 with `nowrap`. |
| 6 | `1440x900-s3-100.jpg`, `1440x900-s4-000.jpg` | At the end of S3 the dot filled 80% of the height, and the end sentence sat on the red dome instead of under the dot. | The S3→S4 push is now a monotone curve through four knots. The dot is about 30% of the short side at S3 100% and only fills the screen at S4 40%. The sentence is placed under the dot's live radius (`--dotr`). |
| 7 | `1440x900-s6-050.jpg`, `1440x900-s6-100.jpg` | The S6 copy was bone on the bone `T` and hidden behind the front `I`. | The copy moved to its own fixed layer above the front text, with `mix-blend-mode: difference`. |
| 8 | `1440x900-s5-050.jpg`, `1440x900-s5-075.jpg` | The card images were nearly black. The chain card was empty: its framing ignored the pendant's roll. The engraving card cropped `LOOK WITHIN`. | The studio is lifted during capture. The chain target is rotated with the roll. The engraving is framed to the lid's width. The crystal card now shows the lid open. |
| 9 | `1440x900-s7-100.jpg`, `1440x900-s8-100.jpg` | The matte-black case had almost no form against the black field. | Matte black metalness is now 0.45, and a front scrim was added to the studio. |
| 10 | `public/posters/s2.jpg` | A hard horizontal reflection band crossed the dial at high tier. | Crystal reflections are capped at 55% specular and 45% environment. The dial and dot card captures turn the crystal off. |

## Round 2 — 390×844, all scenes, and reduced motion

| # | Screenshot | Defect | Fix |
| --- | --- | --- | --- |
| 1 | `390x844-s7-100.jpg` | The pressed `MATTE BLACK` pill was blank on touch. The hover fill is turned off for coarse pointers, so the inverted label sat on nothing. | On coarse pointers, pressed and hot pills get a solid `--fg` background. |
| 2 | `reduced-1440-*.jpg`, `reduced-390-*.jpg` | None. All copy and posters show, S4 is flat red with white type, the footer logo is cropped at the bottom, and the console is clean. | — |

## Round 3 — 1920×1080, all scenes, and a re-check of the fixed frames

| # | Screenshot | Defect | Fix |
| --- | --- | --- | --- |
| 1 | `1920x1080-s1-000.jpg` | The skip link peeked 8 px into the top-left corner. `translateY(-200%)` did not clear the 40 px margin. | The link sits at `top: 0` with `translateY(-110%)` and slides to the margin on focus. |
| 2 | `reduced-390-*.jpg` | A single full-page capture left later sections blank. That was a capture artifact of `content-visibility`, not a page bug. | The reduced pass now takes one viewport shot per section. Every section renders and fades in. |

## Round 4 — re-shoot after the fixes

`1440x900-s1-*`, `1440x900-s7-*`, `390x844-s7-*`, `1920x1080-*` and `reduced-{1440,390}-*`: **no defects**, and no console errors in any pass.

## Round 5 — full recheck at 1440×900 and 390×844, plus keyboard

| # | Screenshot or check | Defect | Fix |
| --- | --- | --- | --- |
| 1 | `1440x900-s3-050.jpg` | The top and bottom rows stayed bone over the light grey dial. The small labels fell well under 4.5:1 contrast. | A `grey` interface theme (ink text) runs from S3 33% until the red in S4. |
| 2 | `1440x900-s2-075.jpg`, `1440x900-s3-000.jpg` | A hard horizontal band crossed the dial while the lid opened. It was the crystal reflecting the edge of the studio's fill card. | The crystal gets its own studio environment without the fill card and scrim. |
| 3 | `390x844-s7-100.jpg` | The finish pills wrapped onto two rows. The brief asks for one row on phones. | Tighter pill padding and spacing on phones, no wrap. |
| 4 | `390x844-s8-025.jpg` | Leaving S7, the pills and size toggle slid across the S8 dial. | They fade out over the first 30% of the scroll into S8. |
| 5 | `1440x900-s8-100.jpg` | With no waitlist endpoint, the email field still took typing that could never send. | The field is disabled along with the `OPENING SOON` pill. |
| 6 | `scripts/shots.mjs` | Software GL runs at about 2 fps, so 1.7 s was too short for scrub and interface colour to settle. Some frames showed stale state. | Each shot now waits until the scene's progress stops moving, plus 1.5 s. |
| 7 | Keyboard, 1440×900 | None. Tab reaches, in visual order: skip link, nav, all 8 pager marks, RESERVE, the S5 size pill, finish pills, size toggle, FLIP and BACK TO TOP. Each has a focus ring. Enter or Space changes finish, size and side. | — |

Re-shoot after the fixes (`1440x900-s2/s3/s4/s7/s8-*`, `390x844-s3/s7/s8-*`) and back-to-top: **no defects**, and no console errors. All posters, cards and `og.jpg` were re-rendered with the final crystal.

## Round 6 — new motion, calm mode and copy (code review, then verified)

An independent review of the new code, with every finding checked a second time by trying to refute it. All seven held up and are fixed.

| # | Where | Defect | Fix |
| --- | --- | --- | --- |
| 1 | `src/gl/stage.ts` | A fast sweep of the pointer across the compass made the dot's spring overshoot to about 16.4 mm, through the case wall and the glass. | The lean is clamped at 14.8 mm and the outward speed is dropped at the edge. |
| 2 | `src/gl/stage.ts` | With the dot's lean switched off, the spring kept running and re-rendered identical frames for up to 2 s. | It snaps to the centre at once when the lean is off (invisible, since the drawn lean is 0). |
| 3 | `src/scenes/s8-reserve.ts` | The alignment ring started at the dial's x and the leaned dot's y. | It grows out of the dot and settles on the dial's centre. |
| 4 | `src/scenes/s8-reserve.ts` | After the lid shut at the end, the cursor could still lock onto the hidden dot (flash, ring, YOU ARE HERE. on a closed lid). | Alignment, and the touch tap, run only while the lid is fully open; a lock releases as it starts to close. |
| 5 | `src/scenes/s5-object.ts` | In calm mode the card row said "Drag to look closer." but could not be dragged (the drag needed Lenis). | Dragging works with native scrolling. |
| 6 | `src/experience.ts` | In calm mode, nav links smooth-scrolled through every scene on the way, the strongest motion on the site. | Calm jumps straight to the scene. |
| 7 | `src/experience.ts` | Scrolling on during the 4.6 s drop-in cut its remaining swing and twist dead. | The remaining intro motion carries into whatever scene is showing. |

Also: two comments that still said reduced motion gets the poster layout were corrected.

## Round 7 — orbit text (code review, then verified)

Phone and desktop shots of the new curved text came out clean. An independent review then found 11 issues in `src/ui/orbit.ts` and its wiring, and a second pass confirmed all of them. All are fixed.

| # | Where | Defect | Fix |
| --- | --- | --- | --- |
| 1 | `orbit.ts` | The letter-by-letter writing never ran: the reveal cache started at NaN, and every comparison with NaN is false. | The cache starts at -1. |
| 2 | `orbit.ts` | The letters faded with `opacity` on `tspan`, which Chrome and Safari ignore. | `fill-opacity`, which every browser applies. |
| 3 | `orbit.ts` | After a hide, the first frame shown again could flash at the old opacity. | Hiding forces the next opacity write. |
| 4 | `experience.ts` | The text read the object's position before the 3D frame was posed, so it trailed by one frame and wobbled in the S4 dive. | The 3D frame is posed first, then the interface. |
| 5 | `s3-empty.ts`, `s4-dot.ts` | S3 and S4 both wrote the seal every frame for the rest of the page. | S3 owns it until it ends, then S4. |
| 6 | `s4-dot.ts` | A fast scroll back from S4 into S3 briefly put the finished seal back. | S4 uses how much S3 has written. |
| 7 | `s4-dot.ts` | In calm mode the seal sat on top of the red as it faded up. | Calm fades the seal out first (2%–13%). |
| 8 | `s3-empty.ts`, `s4-dot.ts` | In calm mode the seal still turned with the scroll. | No turn in calm mode. |
| 9 | `s8-reserve.ts` | On touch, after one tap, the alignment never released, so "You are already guided." never came back. | Release also runs for touch (scroll back to S7, or the lid closing). |
| 10 | `s1-hero.ts` | In calm mode on phones, the curved tagline popped in before the Compass faded in. | It fades in with the other labels. |
| 11 | `s1-hero.ts`, `s8-reserve.ts` | On phones the end line wrapped up the sides of the small case to the screen edge. | It is limited to 60% of the half circle, a gentle curve. |

## Round 8 — full pass before publishing (six reviewers, each verified)

Six independent reviews covered desktop design, phone design, accessibility, runtime code, performance and deployment, and content. A second agent checked every finding against the code and screenshots. All 53 findings (a few overlapping) were confirmed and fixed. The main ones:

| # | Area | Defect | Fix |
| --- | --- | --- | --- |
| 1 | Phone | The 3D was drawn at the window height but shown at 100vh, so with the toolbar showing the Compass was stretched and the curved text sat off it. Toolbar moves also rebuilt every scroll trigger. | Sized from the canvas box. Resizes that leave it unchanged are ignored. |
| 2 | Phone | Bottom-anchored text (S2, S3, S7, S8) sat under the browser toolbar, and the S7 controls under the pager. | Lifted by `--vb`, the hidden strip. |
| 3 | Phone | The bottom row overran the screen at 390px and cut the RESERVE pill at 360px. | Tighter gap; the count hides under 420px. |
| 4 | Phone | With the menu open in a light scene, the close pill was ink on black. The page also scrolled and tabbed behind it. | Bone controls over the menu, the page behind it inert, no scroll-through. |
| 5 | Phone | Landscape phones got the desktop layout in 390px of height, with overlaps. | Still layout when sideways, with the place kept. |
| 6 | Desktop | At 1920 and above, YOU ARE HERE. ran into the email field. | The form sits below half the title's height. |
| 7 | Desktop | The S6 sentence sat on TIME's bottom edge and the blend split each word in two. | On landscape screens it stays inside the letters' height. |
| 8 | Desktop | The fixed bottom row sat on the footer's GUIDE. | It fades out past S8. |
| 9 | Desktop | The 404 title's two lines overlapped. | Line height 0.9, balanced lines. |
| 10 | Desktop | Card captions sat 12 to 50px from their labels. | `align-content: start`. |
| 11 | A11y | The S4 heading, S3 list and S6 copy were hidden from screen readers by `visibility`. | Opacity, and a hidden copy for S6. |
| 12 | A11y | The focus ring on the selected size option was black on black. Tabbing to an off-screen S5 card did not bring it into view. | Ring in `--fg`; focus scrolls the truck to the card. |
| 13 | A11y | In Windows High Contrast the cursor dot vanished. | `forced-color-adjust: none` on the cursor. |
| 14 | Nav | Menu and pager landed on an empty bone screen for S5 (phones) and S6. | They land where each scene's content is showing. |
| 15 | Runtime | Animations ran 2–4× faster on 120–240 Hz screens. | Eased by elapsed time. |
| 16 | Runtime | Card images were captured at half the shipped size, blurry on 2× screens. Resizing never refitted the card scale. | Captured at the image size; refitted on resize. |
| 17 | Runtime | The dot's clearcoat reached exactly 0 at S4, compiling a new shader mid-scroll. | It never goes below 0.001. |
| 18 | Runtime | A quick second tap on MENU left it open but invisible. | Tweens are killed before each open or close. |
| 19 | Runtime | WebGL 1 browsers loaded the 3D chunk before falling back; with storage blocked the fallback could reload forever. | WebGL 2 required up front; the address flag is used when storage is blocked. |
| 20 | Perf | The 3D chunk only started downloading after the motion chunk ran. | Both are requested at once. |
| 21 | Deploy | No share image or canonical link on GitHub Pages; outdated action versions and broad permissions. | The address comes from the Pages settings; current actions, least privilege. |
| 22 | Content | No licence for the code or the bundled fonts. | All rights reserved for the code; the OFL notice ships with the fonts. |

Smaller fixes: curly apostrophes in the form messages, the crystal card's alt text, a home-screen icon, a 404 page title, `text-wrap` on serif lines, the tap highlight on links, disabled controls no longer drawing the cursor ring, the cursor's hover state refreshed on scroll, pills that stay put in calm mode, dead code removed, and the README, Node version and screenshot script brought up to date.

A second independent review of these changes found four more, all fixed: the keyboard-only truck scroll in S5 also ran on mouse presses and could swallow a click; a failed load of the motion chunk left the preloader up forever (it now falls back); the toolbar lift squeezed the unpinned S5 stack on phones (removed there); and `engines` promised a Node version the audit tools do not support (now 22.19+).

## Audit (`npm run audit`)

Latest run, after round 8:

- **JavaScript before the 3D chunk:** 54.0 KB gz (budget 120).
- **3D chunk:** 152.8 KB gz (budget 220).
- **Still layout (`?static`):** Performance 94, Accessibility, Best Practices and SEO 100. LCP 1.87 s, CLS 0, transfer 241 KB.
- **3D path:** Accessibility, Best Practices and SEO 100, CLS 0, transfer 471 KB.
  - Headless Chrome here draws the 3D with SwiftShader (software GL, no GPU), so every frame costs seconds of main-thread time. Its Performance score (59) measures the software renderer, not the site, and is printed but not budgeted.
  - Earlier rounds audited only the still layout, because this headless Chrome had no WebGL then. The audit now runs both paths explicitly.
- **Reports:** `reports/lighthouse-mobile-static.html` and `reports/lighthouse-mobile-motion.html` (not committed; `npm run audit` writes them).
- **Machine:** Lighthouse's CPU benchmark index here is about 700, a slow machine, so scores vary by a few points between runs.
