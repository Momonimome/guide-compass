import * as THREE from 'three';
import { breathe } from '../lib/frame';
import { DEG, lerp, smoothstep, span } from '../lib/math';
import { Compass } from './compass';
import { CASE_RADIUS, DOT_HEIGHT, DOT_RADIUS } from './dimensions';
import { DotSpring } from './dot-spring';
import { FINISHES, type FinishId, Materials } from './materials';
import { basePose, FOV, POSE_KEYS, type Pose, viewHeight } from './pose';
import { Quality } from './quality';
import { buildStudio } from './studio';
import { loadSvgImage } from './textures';

/** Idle swing: how far, and how long one swing takes. */
const SWAY_ANGLE = 2.2 * DEG;
const SWAY_SECONDS = 6.5;
/** How far the Compass turns toward the pointer, and how quickly it gets there. */
const PARALLAX_ANGLE = 7 * DEG;
const PARALLAX_EASE = 0.06;
/** The dome's flash when the visitor's dot lands on it. */
const FLASH_SECONDS = 0.3;

const KEY_INTENSITY = 1.2;

/** A circle on screen, in CSS pixels. */
export interface ScreenCircle {
  x: number;
  y: number;
  r: number;
}

/**
 * The one WebGL canvas. Scenes write to `pose`; `frame()` draws it, and only when something
 * has changed since the last frame.
 */
export class Stage {
  readonly scene = new THREE.Scene();
  readonly pose: Pose = basePose();
  /** Turns added by the visitor on top of the pose: finish change, flip, touch drag. */
  readonly turn = { spin: 0, flip: 0, drag: 0 };
  /** Called when the graphics card drops the context. */
  onLost: (() => void) | null = null;

  /** Main light. The poster tool moves it for raking close-ups. */
  readonly key = new THREE.DirectionalLight('#fff', KEY_INTENSITY);
  /** A lamp close to the case, so light falls off across the lid instead of lying flat. */
  readonly lamp = new THREE.PointLight('#fff', 5200, 0, 2);
  private readonly sweep = new THREE.PointLight('#fff', 0, 0, 0);

  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 4000);
  private readonly spring: DotSpring;

  private width = 1;
  private height = 1;
  private enabled = true;
  private dirty = true;
  private flashLeft = 0;
  private lastTurn = 0;
  private lastPosed = 0;
  private readonly drawn = basePose();
  private readonly startedAt = performance.now();
  private readonly point = new THREE.Vector3();

  /** Pointer in CSS pixels, and its position on screen (-1..1) with an eased copy. */
  private readonly pointer = { px: 0, py: 0, x: 0, y: 0, easedX: 0, easedY: 0, seen: false };

  /**
   * Builds the stage in steps, with a pause after each.
   * `calm`: no idle sway, no turning toward the pointer, no bounce on the dot.
   */
  static async create(canvas: HTMLCanvasElement, logoSvg: string | null, calm: boolean) {
    const logo = await loadSvgImage(logoSvg);
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    // three.js keeps quiet about a context lost during set-up, with half the scene on the card.
    let isLost = false;
    canvas.addEventListener('webglcontextlost', () => {
      isLost = true;
    });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setClearColor('#000', 0);
    // Checking a shader waits for its compiler, so only development pays for it.
    renderer.debug.checkShaderErrors = import.meta.env.DEV;
    const quality = new Quality(gpuName(renderer.getContext()));
    await breathe();

    const studio = await buildStudio(renderer);
    await breathe();

    const { tier } = quality;
    const materials = new Materials(logo, tier, renderer.capabilities.getMaxAnisotropy());
    materials.crystal.envMap = studio.keyOnly;
    await breathe();

    const compass = new Compass(materials, tier);
    await breathe();

    const stage = new Stage(canvas, renderer, quality, materials, compass, calm);
    stage.scene.environment = studio.full;
    if (isLost) throw new Error('The graphics context was lost during set-up');
    return stage;
  }

  private constructor(
    readonly canvas: HTMLCanvasElement,
    readonly renderer: THREE.WebGLRenderer,
    private readonly quality: Quality,
    private readonly materials: Materials,
    private readonly compass: Compass,
    private readonly calm: boolean,
  ) {
    quality.onLow = () => {
      compass.chain.setTier('low');
      this.resize();
    };
    this.scene.environmentIntensity = 1.7;
    this.spring = new DotSpring(calm);

    this.key.position.set(-120, 200, 300);
    this.lamp.position.set(-46, 58, 62);
    this.scene.add(this.compass.root, this.key, this.lamp, this.sweep);
    this.setFinish('black');
    this.resize();

    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault(); // asks the browser to restore it
      this.onLost?.();
    });
    document.addEventListener('visibilitychange', () => {
      this.quality.gap();
      this.invalidate();
    });
    window.addEventListener('pointermove', (event) => this.trackPointer(event), { passive: true });
  }

  // ---------- Set-up ----------

  /** Compiles every shader up front, off the main thread where the browser can. */
  async compile() {
    this.applyPose();
    await this.renderer.compileAsync(this.scene, this.camera);
  }

  get size() {
    return { width: this.width, height: this.height };
  }

  /**
   * Sizes the drawing to the canvas's CSS box, not the window. On phones the window shrinks
   * while the browser's toolbar shows, but the canvas and the 100vh scenes do not; following
   * the window would stretch the Compass and part it from the text that orbits it.
   */
  resize() {
    this.width = this.canvas.clientWidth || window.innerWidth;
    this.height = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(this.quality.pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.invalidate();
  }

  /** Whether the drawing still matches the canvas's box and the screen's pixel density. */
  get fits() {
    const { clientWidth, clientHeight } = this.canvas;
    return (
      clientWidth === this.width &&
      clientHeight === this.height &&
      this.renderer.getPixelRatio() === this.quality.pixelRatio
    );
  }

  // ---------- State ----------

  /** Scenes that cover the canvas switch it off, and nothing is drawn. */
  setEnabled(on: boolean) {
    if (on === this.enabled) return;
    this.enabled = on;
    this.canvas.classList.toggle('is-off', !on);
    this.quality.gap();
    if (on) this.invalidate();
  }

  get isEnabled() {
    return this.enabled;
  }

  /** Draw the next frame even if the pose has not changed. */
  invalidate() {
    this.dirty = true;
  }

  setFinish(id: FinishId) {
    this.materials.setFinish(id);
    this.compass.chain.setColor(FINISHES[id].chain);
    this.invalidate();
  }

  /** The highlight on the dome flares once. */
  flash() {
    this.flashLeft = 1;
    this.invalidate();
  }

  // ---------- Drawing ----------

  /** Called every animation frame; draws only when something changed. */
  frame(now: number) {
    if (!this.enabled || document.hidden) {
      this.spring.idle(now);
      return;
    }
    const dotMoving = this.stepDot(now);
    const turn = this.turn.spin + this.turn.flip + this.turn.drag;
    const needed =
      this.dirty ||
      dotMoving ||
      this.flashLeft > 0 ||
      turn !== this.lastTurn ||
      this.isSwaying() ||
      this.isTurning() ||
      this.poseChanged();
    if (!needed) {
      this.quality.gap();
      return;
    }
    // Before drawing: a change of tier resizes the canvas, which also clears it.
    this.quality.sample(now);
    this.lastTurn = turn;
    this.dirty = false;
    this.applyPose(now);
    this.renderer.render(this.scene, this.camera);
    Object.assign(this.drawn, this.pose);
  }

  private isSwaying() {
    return !this.calm && this.pose.sway > 0.001;
  }

  private isTurning() {
    const { x, y, easedX, easedY } = this.pointer;
    const left = Math.abs(x - easedX) + Math.abs(y - easedY);
    return !this.calm && this.pose.parallax > 0 && left > 0.0005;
  }

  private poseChanged() {
    return POSE_KEYS.some((key) => Math.abs(this.pose[key] - this.drawn[key]) > 1e-5);
  }

  /** Moves the model, camera and lights to the current pose. */
  applyPose(now = performance.now()) {
    const { pose, compass, turn, materials } = this;
    // Easing follows elapsed time, so it runs at the same speed at 30, 60 or 240 Hz.
    const dt = this.lastPosed ? Math.min(0.1, Math.max(0, (now - this.lastPosed) / 1000)) : 1 / 60;
    this.lastPosed = now;

    const eased = 1 - (1 - PARALLAX_EASE) ** (dt * 60);
    this.pointer.easedX += (this.pointer.x - this.pointer.easedX) * eased;
    this.pointer.easedY += (this.pointer.y - this.pointer.easedY) * eased;
    const parallax = this.calm ? 0 : PARALLAX_ANGLE * pose.parallax;

    compass.root.position.y = pose.drop;
    compass.root.scale.setScalar(pose.scale);
    compass.root.rotation.set(
      pose.pitch + this.pointer.easedY * parallax,
      pose.yaw + this.pointer.easedX * parallax + turn.spin + turn.flip + turn.drag,
      pose.roll,
      'YXZ',
    );
    const seconds = (now - this.startedAt) / 1000;
    const sway = this.calm ? 0 : pose.sway * SWAY_ANGLE;
    compass.sway.rotation.z = pose.swing + sway * Math.sin((seconds * Math.PI * 2) / SWAY_SECONDS);

    const lean = this.leanAmount();
    compass.dot.position.set(this.spring.x * lean, this.spring.y * lean, 0);
    compass.setLid(pose.lid);
    compass.chain.setLayout(pose.layout);
    compass.crystal.visible = pose.crystal > 0.001;
    materials.setCrystal(pose.crystal);
    materials.setDotFlat(pose.dotFlat);

    this.aimCamera();
    this.setLights(dt);
  }

  /** How far FLIP has turned the Compass around: 0 from the front, 1 from the back. */
  get backShare() {
    return (1 - Math.cos(this.turn.flip)) / 2;
  }

  /**
   * Straight down -Z at the target; a lens shift then slides the target to (sx, sy). From the
   * back the lid lies on the other side of the case, so the framing is mirrored.
   */
  private aimCamera() {
    const { camera, pose } = this;
    const sx = lerp(pose.sx, 1 - pose.sx, this.backShare);
    camera.position.set(pose.tx, pose.ty, pose.tz + pose.dist);
    camera.near = Math.max(0.05, pose.dist * 0.08);
    camera.far = pose.dist + 900;
    camera.updateProjectionMatrix();
    const m = camera.projectionMatrix.elements;
    m[8] = 1 - 2 * sx;
    m[9] = 2 * pose.sy - 1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  private setLights(dt: number) {
    const { pose, compass, sweep } = this;
    this.flashLeft = Math.max(0, this.flashLeft - dt / FLASH_SECONDS);
    this.key.intensity = KEY_INTENSITY + 5 * Math.sin(this.flashLeft * Math.PI);

    const sweeping = pose.sweep >= 0 && pose.sweep <= 1;
    sweep.intensity = sweeping ? 3.2 * Math.sin(Math.PI * pose.sweep) : 0;
    if (!sweeping) return;
    compass.root.updateMatrixWorld(true);
    compass.lidFace.getWorldPosition(sweep.position);
    sweep.position.x += 68 * pose.sweep - 34;
    sweep.position.y += 10;
    sweep.position.z += 26;
  }

  // ---------- The dot and the pointer ----------

  private trackPointer(event: PointerEvent) {
    this.pointer.px = event.clientX;
    this.pointer.py = event.clientY;
    this.pointer.x = (event.clientX / this.width) * 2 - 1;
    this.pointer.y = (event.clientY / this.height) * 2 - 1;
    this.pointer.seen = true;
  }

  /** The dot leans only once the lid is open far enough to see it. */
  private leanAmount() {
    return this.pose.follow * smoothstep(span(this.pose.lid, 15, 100));
  }

  private stepDot(now: number) {
    if (this.leanAmount() <= 0.001) {
      this.spring.reset();
      this.spring.idle(now);
      return false;
    }
    if (!this.pointer.seen) return this.spring.step(now, null);
    const dial = this.caseScreen();
    const pxPerMm = dial.r / CASE_RADIUS;
    return this.spring.step(now, {
      x: (this.pointer.px - dial.x) / pxPerMm,
      y: (dial.y - this.pointer.py) / pxPerMm,
    });
  }

  // ---------- Where things are on screen ----------

  /** The dial's centre and the case's radius. */
  caseScreen(): ScreenCircle {
    return this.project(0, 0, 0, CASE_RADIUS);
  }

  /** The enamel dot, wherever it has leaned to. */
  dotScreen(): ScreenCircle {
    const { x, y } = this.compass.dot.position;
    return this.project(x, y, DOT_HEIGHT / 2, DOT_RADIUS);
  }

  /** The case's swing in degrees, clockwise, for text that hangs with it. */
  get tilt() {
    return -this.compass.sway.rotation.z / DEG;
  }

  /** A sphere of `radiusMm` at a point on the case, as a circle on screen. */
  private project(x: number, y: number, z: number, radiusMm: number): ScreenCircle {
    this.compass.root.updateMatrixWorld(true);
    this.compass.body.localToWorld(this.point.set(x, y, z)).project(this.camera);
    return {
      x: (this.point.x * 0.5 + 0.5) * this.width,
      y: (0.5 - this.point.y * 0.5) * this.height,
      r: (radiusMm * this.pose.scale * this.height) / viewHeight(this.pose.dist),
    };
  }

  /** World position of the lid's engraved face, for the close-up that aims at it. */
  lidCentre() {
    this.compass.root.updateMatrixWorld(true);
    return this.compass.lidFace.getWorldPosition(new THREE.Vector3());
  }
}

/** The graphics chip's name, or '' where the browser hides it. */
function gpuName(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
}
