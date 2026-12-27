# Decisions

What the [brief](../brand/BRIEF.md) left open, where the finished site departs from it, and why.
[REVIEW.md](REVIEW.md) logs the defects found along the way.

## What the owner changed after the brief

### Copy

Everything not listed here is the brief's own wording.

| Where                    | Brief                                | Now                                                                                      |
| ------------------------ | ------------------------------------ | ---------------------------------------------------------------------------------------- |
| Top row                  | `INFO:` label before the three lines | Label removed; the three lines stay.                                                     |
| S1 tagline               | No north. / _No needle._             | Your north. / _Your calling._                                                            |
| S2 second line           | This one _doesn't._                  | This one _points to you._                                                                |
| S4 red screen            | YOU ARE / THE POINT / OF REFERENCE   | YOU ARE / THE START / AND THE END                                                        |
| S8 line before alignment | Bring the dot home.                  | You are already *guide*d. ("guide" in italics, so the brand name shows inside the word.) |

### Motion

- **Less motion still means 3D (`is-calm`).** The brief sent visitors who ask for reduced motion to
  the still layout. They now get the same story, gentler: native scrolling, no idle sway, no turning
  toward the pointer, no fall at the start, and in S4 the red fades up instead of the camera diving
  into it. Links jump straight to their scene.
- **The dot follows you.** Once the lid is open, the enamel dot leans toward the pointer on a damped
  spring. It is back at the centre before S3's push into it. In S8 the pointer and the dot meet.
- **The lid closes at the end,** as the footer scrolls in and while the Compass is still in view.
- **The Compass drops in.** It falls from above the screen, the chain catches it, and it swings to
  rest. A visitor who scrolls on early keeps what is left of the swing, so nothing jumps.

### Words that belong to the object

Lines are set on circles around the Compass, like the lettering on a seal (`src/ui/orbit.ts`). They
follow it on every frame and write themselves in, letter by letter: the tagline on phones, S3's
closing sentence around the dot, and "You are already *guide*d." in S8. The same words stay in the
page as ordinary text for screen readers.

## Architecture

- **Three versions of one page.** `src/head.ts` runs before first paint and picks the 3D story, its
  calm version or the still layout. Without JavaScript the still layout shows by itself, from the
  same HTML.
- **WebGL 2 or the still layout.** three.js needs WebGL 2, so older browsers are never sent the 3D
  code. If the 3D fails to start, or the graphics card drops it and does not recover within four
  seconds, the page reloads once into the still layout. The flag lasts for one load: one bad moment
  of a graphics card must not leave a visitor on the still version for good.
- **Poses are pure functions** of the viewport and the scroll (`src/scenes/poses.ts`). The live
  scenes and the poster tool share them, so the pictures always match the 3D, and unit tests cover
  the framings.
- **One director, one frame.** `src/director.ts` does everything in a fixed order: pose, colours,
  draw, page elements. Text that follows the Compass therefore reads the frame that was just drawn,
  and never trails it by one.
- **Nothing is drawn while nothing changes.** The canvas skips frames when the pose, the dot and the
  pointer are all at rest, and switches off behind scenes that cover it.
- **Crossing the phone breakpoint reloads the page,** at the same place in the story. The two layouts
  differ in framing, scroll lengths and S5's row, all fixed when the scenes are built, and a clean
  start is more reliable than taking one apart live. Any other resize refits the page in place.
- **A window under 560 px high gets the still layout:** a phone on its side, or a laptop zoomed in to
  150%. The scenes would overlap there.
- **The 3D is sized from the canvas, not the window.** On phones the window shrinks while the
  browser's toolbar shows, but the scenes do not. `--vb` is the strip hidden under that toolbar, and
  text at the bottom of a scene is lifted by it.
- **Motion follows elapsed time,** so it feels the same at 30, 60, 120 and 240 Hz.

## The 3D model

- **Built in code.** No model file and no texture files: the case is a turned profile, the chain one
  instanced mesh, and the dial and engravings are drawn on canvases. All of it is smaller than one
  photograph.
- **Chain links.** 2.6 × 1.7 mm is read as the link's centreline, so that the 0.45 mm wire interlocks
  at a 1.9 mm pitch.
- **Matte black is only half metal.** A fully metallic near-black reads as a hole on the black page.
- **The studio.** Metal shows only what it reflects, so the light is a room of glowing panels. The
  crystal reflects the key lights alone: on its dome, the others would read as bands across the dial.
- **The crystal is a reflection, not a refraction.** A thin, clear dome shows only its highlights.
  Real transmission would draw the scene twice for the same picture.
- **The dot is exactly `#D4121A`** when it fills the screen in S4. It is left out of tone mapping and
  flattens on the way, so the page's own red circle can take over unseen.
- **The dot's shadow is even on every side.** The light comes from the top left, and the shadow once
  fell the other way. Up close, inside a ring of words, that read as a mistake and not as light.
- **Two quality tiers.** Weak graphics chips start on the low tier. Others drop to it if their first
  40 frames average more than 22 ms.

## Scenes

- **S3 and S4 are one push.** A single smooth curve runs through four framings: the open Compass, a
  dial that has outgrown the screen, a dot small enough for words to circle it, and nothing but red.
- **A fourth colour theme, `grey`.** While the brushed dial lies under the interface, the fixed rows
  turn to ink. Bone would fail contrast there.
- **S5's row on phones is a native horizontal scroller.** The section is held only briefly, and
  scrolling the page never moves the cards, which would fight the thumb.
- **S5's crystal card shows the lid open,** because a closed lid hides the crystal.
- **S6's chain keeps pace with the page.** The brief tracks along 240 mm of chain. At that speed the
  links jump a whole link or more between two frames, and as they all look alike, the chain seems to
  stand still. It now shows 54 mm, moves from the first frame, and hangs almost level.
- **S6's copy has a strip of its own** below the letters, so small text never crosses TIME.
- **S7 and S8 fade early.** Controls and text leave before they would slide under the fixed rows or,
  on phones, across the Compass.
- **The Compass faces front again after S7.** FLIP shows the engraved back, with the framing mirrored
  to make room for the lid on its other side. The scenes around it need the dial, so on leaving, the
  Compass turns back by itself.
- **The last line does not need a pointer.** YOU ARE HERE rises when the pointer meets the dot, on
  touch with a tap on the Compass, and by itself for a visitor who arrives with the keyboard.
- **The form cannot pretend.** With no endpoint and no address it reads OPENING SOON and is switched
  off in the HTML itself.

## Speed

`npm run size` and `npm run audit` hold the site to [`scripts/budgets.json`](../scripts/budgets.json).

- **Each version loads only its own code.** The still layout ships under 5 KB of JavaScript.
- **Starting up is cut into steps,** with a pause after each piece of work on the graphics card, so
  the preloader keeps moving. The scenes are the exception: ScrollTrigger would measure the page
  again in every pause between them.
- **Fonts are cut to the characters in use,** 11 to 15 KB each. **Pictures are AVIF,** 2 to 16 KB
  each, with JPEG for older browsers.
- **The performance score is held on the still layout only.** Lighthouse slows a computer down to
  imitate a phone, and building a 3D scene is work on any phone. The 3D story's score is printed for
  information, while its accessibility, best practice and SEO scores are held to 100.

## Privacy and security

- **No requests to other sites.** Fonts, pictures and code all come from the site itself, and it sets
  no cookies and measures nobody, so it needs no consent banner. The browser tests fail on any
  request to another origin.
- **A strict Content-Security-Policy** is written into both pages at build time. The one inline
  script is allowed by its hash, and the waitlist's address is added only when there is one.
- **Not published:** `refs/` holds other people's reference images, and `reports/`, `shots/` and the
  planning files are made or used locally.
