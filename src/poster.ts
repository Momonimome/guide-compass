import guideLogo from '../brand/guide-logo.svg?raw';
import { LID_OPEN } from './gl/dimensions';
import type { FinishId } from './gl/materials';
import { basePose, distFor, type Pose } from './gl/pose';
import { Stage } from './gl/stage';
import { find, loadFonts } from './lib/dom';
import { nextFrame } from './lib/frame';
import { DEG } from './lib/math';
import { isPhone, type View } from './lib/viewport';
import { emptyPose, finishesEnd, heroPose, openEnd, reserveEnd, timePose } from './scenes/poses';

/**
 * The poster tool. ?poster=<id> draws one picture of the live 3D model, filling the window,
 * and marks the document `data-ready` when it can be photographed. scripts/posters.mjs opens
 * each in turn to make every product picture on the site, so none can drift from the model.
 *
 *   s1 s2 s3 s6 s8         the end of a scene
 *   s7-<finish>-<side>     a finish from the front or back
 *   card-<part>            a close-up for the cards in S5
 */
export async function drawPoster() {
  const id = new URLSearchParams(location.search).get('poster') ?? 's2';
  await loadFonts();
  const stage = await Stage.create(find<HTMLCanvasElement>('canvas.stage'), guideLogo, true);
  const [kind, name, side] = id.split('-');

  if (kind === 'card') {
    drawCard(stage, name);
  } else {
    stage.renderer.setClearColor('#050505', 1); // --black
    const { width, height } = stage.size;
    const pose = scenePose(kind, { vw: width, vh: height, phone: isPhone() });
    Object.assign(stage.pose, pose, { sway: 0, parallax: 0 });
    if (name) stage.setFinish(name as FinishId);
    if (side === 'back') stage.turn.flip = Math.PI;
  }

  await stage.compile();
  stage.invalidate();
  stage.frame(performance.now());
  await nextFrame();
  document.documentElement.dataset.ready = '';
}

function scenePose(scene: string, view: View): Pose {
  const pose = basePose();
  switch (scene) {
    case 's1':
      return heroPose(view);
    case 's2':
      return openEnd(view);
    case 's3':
      emptyPose(view, 1, pose);
      return pose;
    case 's6':
      timePose(view, 1, pose);
      return pose;
    case 's7':
      return finishesEnd(view);
    case 's8':
      return reserveEnd(view);
    default:
      throw new Error(`Unknown poster: ${scene}`);
  }
}

// ---------- Cards ----------

type Card = 'dial' | 'dot' | 'crystal' | 'case' | 'crown' | 'chain' | 'engraving';

/** Framing of each card. `aspect` is the picture's height over its width. */
const CARDS: Readonly<Record<Card, (aspect: number) => Partial<Pose>>> = {
  /** Straight down, with the dial filling the frame. */
  dial: (aspect) => ({ dist: distFor(32.2 * aspect, 1), crystal: 0 }),
  /** Low over the dial, onto the enamel dome. */
  dot: () => ({
    pitch: -60 * DEG,
    yaw: 8 * DEG,
    dist: distFor(11, 1),
    tz: 0.6,
    sy: 0.55,
    crystal: 0,
  }),
  /** From the side, for the crystal's profile. */
  crystal: () => ({ yaw: -72 * DEG, pitch: 4 * DEG, dist: distFor(30, 1), ty: 2 }),
  case: (aspect) => ({
    lid: 0,
    yaw: -38 * DEG,
    pitch: 16 * DEG,
    dist: distFor(62, 1) * Math.max(1, aspect),
    ty: 4,
    sy: 0.52,
  }),
  crown: () => ({
    lid: 0,
    pitch: 26 * DEG,
    yaw: -14 * DEG,
    ty: 26,
    tz: -2,
    dist: distFor(19, 1),
  }),
  /** The left strand just above the bow, rolled so that the links run diagonally. */
  chain: () => {
    const roll = 18 * DEG;
    const [x, y] = [-3.5, 47];
    return {
      roll,
      pitch: 8 * DEG,
      tx: x * Math.cos(roll) - y * Math.sin(roll),
      ty: x * Math.sin(roll) + y * Math.cos(roll),
      tz: -3.7,
      dist: distFor(14, 1),
    };
  },
  /** The inside of the lid. drawCard() aims the camera, once the lid is open. */
  engraving: (aspect) => ({
    yaw: -24 * DEG,
    dist: distFor(36.5 * Math.cos(24 * DEG) * aspect, 1),
  }),
};

function drawCard(stage: Stage, name: string) {
  if (!(name in CARDS)) throw new Error(`Unknown card: ${name}`);
  const card = name as Card;
  const { width, height } = stage.size;
  Object.assign(stage.pose, basePose(), { lid: LID_OPEN }, CARDS[card](height / width));

  // The cards lie on a light page, so the studio is lifted to keep matte black readable there.
  const isFlat = card === 'dial' || card === 'dot';
  stage.scene.environmentIntensity = isFlat ? 2 : 3;
  stage.renderer.setClearColor('#0B0B0C', 1); // --ink
  if (card === 'engraving' || card === 'dot') stage.key.position.set(-400, 60, 90); // raking

  if (card === 'engraving') {
    stage.applyPose();
    const { x, y, z } = stage.lidCentre();
    Object.assign(stage.pose, { tx: x, ty: y, tz: z });
  }
}
