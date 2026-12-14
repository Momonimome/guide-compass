import * as THREE from 'three';
import { Materials, FINISHES, loadLogoImage, type FinishId } from './materials';
import { buildStudio } from './studio';
import { Compass, DOT_APEX_Z } from './compass';
import { Quality } from './quality';

export type { FinishId };

const FOV = 28;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const D2R = Math.PI / 180;

/** Everything a scene can say about the 3D frame. Angles in radians, lengths in mm. */
export interface Pose {
  tx: number; ty: number; tz: number; // camera target (world)
  sx: number; sy: number; // where the target sits on screen, 0..1 from the top-left
  dist: number; // camera distance from the target
  yaw: number; pitch: number; roll: number;
  lid: number; // degrees, 0 closed .. 150 open
  layout: number; // chain: 0 pendant .. 1 line
  sway: number; // idle sway amount, 1 = +-2.2 degrees
  parallax: number; // pointer parallax amount, 1 = up to 7 degrees
  scale: number; // 1 = 40 mm, 0.875 = 35 mm
  drop: number; // intro: pendant raised by this many mm
  swing: number; // intro: extra swing (rad)
  crystal: number; // 0..1 crystal reflections
  dotFlat: number; // 0..1 dot becomes flat #D4121A
  sweep: number; // <0 off, 0..1 highlight sweep across the lid
  follow: number; // 0..1 the enamel dot leans toward the pointer (only while the lid is open)
}

export const basePose = (): Pose => ({
  tx: 0, ty: 0, tz: 0, sx: 0.5, sy: 0.5, dist: 240, yaw: 0, pitch: 0, roll: 0, lid: 0, layout: 0,
  sway: 0, parallax: 0, scale: 1, drop: 0, swing: 0, crystal: 1, dotFlat: 0, sweep: -1, follow: 0,
});

export function lerpPose(a: Pose, b: Pose, t: number, out: Pose): Pose {
  for (const k of Object.keys(a) as (keyof Pose)[]) {
    if (k === 'dist') out.dist = Math.exp(Math.log(a.dist) + (Math.log(b.dist) - Math.log(a.dist)) * t);
    else out[k] = a[k] + (b[k] - a[k]) * t;
  }
  return out;
}

export function copyPose(a: Pose, out: Pose) {
  Object.assign(out, a);
  return out;
}

/** Camera distance at which an object `mm` tall fills `frac` of the viewport height. */
export const distFor = (mm: number, frac: number) => mm / (2 * frac * TAN);

/** How far the dot's centre may travel from the dial centre, in mm (dial 17.55, dot 2.1). */
const DOT_REACH = 12.5;
const DOT_LIMIT = 14.8;

export type Shot = 'dial' | 'dot' | 'crystal' | 'case' | 'crown' | 'chain' | 'engraving';

export class Stage {
  private keyGain = 1;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 4000);
  readonly quality = new Quality();
  readonly mats: Materials;
  readonly compass: Compass;
  readonly pose: Pose = basePose();
  /** Extra yaw from interaction (finish spin, flip, touch drag). */
  readonly extra = { spin: 0, flip: 0, drag: 0 };
  /** Reduced motion: no idle sway, no pointer parallax, no bounce on the dot. */
  readonly calm = document.documentElement.classList.contains('is-calm');
  onLost: (() => void) | null = null;

  private key: THREE.DirectionalLight;
  private sweepLight: THREE.PointLight;
  private rendered = basePose();
  private dirty = true;
  private enabled = true;
  private w = 1;
  private h = 1;
  private pointer = { x: 0, y: 0, lx: 0, ly: 0, px: 0, py: 0, seen: false };
  /** The dot's lean toward the pointer (mm, body space) and its velocity: a damped spring. */
  private dotLean = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };
  private t0 = performance.now();
  private flashK = 0;
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();

  static async create(canvas: HTMLCanvasElement, logoSvg: string | null) {
    const logo = await loadLogoImage(logoSvg);
    return new Stage(canvas, logo);
  }

  private constructor(readonly canvas: HTMLCanvasElement, logo: HTMLImageElement | null) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(this.quality.pixelRatio);

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.enabled = false;
      this.onLost?.();
    });

    this.scene.environment = buildStudio(this.renderer);
    this.scene.environmentIntensity = 1.7;
    this.mats = new Materials(logo, this.renderer.capabilities.getMaxAnisotropy());
    this.mats.crystal.envMap = buildStudio(this.renderer, { fills: false });
    const low = this.quality.tier === 'low';
    this.compass = new Compass(this.mats, low);
    this.scene.add(this.compass.root);

    this.key = new THREE.DirectionalLight(0xffffff, 1.2);
    this.key.position.set(-120, 200, 300);
    this.scene.add(this.key);
    this.sweepLight = new THREE.PointLight(0xffffff, 0, 0, 0);
    this.scene.add(this.sweepLight);

    this.quality.onLow = () => {
      this.renderer.setPixelRatio(1);
      this.compass.setLow(true);
      this.resize();
    };

    window.addEventListener('pointermove', (e) => {
      this.pointer.x = (e.clientX / this.w) * 2 - 1;
      this.pointer.y = (e.clientY / this.h) * 2 - 1;
      this.pointer.px = e.clientX;
      this.pointer.py = e.clientY;
      this.pointer.seen = true;
    }, { passive: true });
    document.addEventListener('visibilitychange', () => { this.quality.gap(); this.dirty = true; });
    this.resize();
  }

  async compile() {
    this.applyPose();
    await this.renderer.compileAsync(this.scene, this.camera);
  }

  get size() { return { w: this.w, h: this.h }; }

  /**
   * Sized from the canvas's own CSS box (100vw x 100vh), not the window: on phones the window
   * shrinks while the browser toolbar shows, but the canvas and the 100vh scenes do not, so
   * drawing at innerHeight would stretch the Compass and put everything that follows it off.
   */
  resize() {
    this.w = this.canvas.clientWidth || window.innerWidth;
    this.h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(this.w, this.h, false);
    this.camera.aspect = this.w / this.h;
    this.dirty = true;
  }

  setEnabled(on: boolean) {
    if (on === this.enabled) return;
    this.enabled = on;
    this.canvas.classList.toggle('is-off', !on);
    this.quality.gap();
    if (on) this.dirty = true;
  }
  get isEnabled() { return this.enabled; }

  invalidate() { this.dirty = true; }

  setFinish(id: FinishId) {
    this.mats.setFinish(id);
    this.compass.chain.setColor(FINISHES[id].chain);
    this.dirty = true;
  }

  /** The dome's highlight flashes once (S8 alignment). */
  flash() {
    this.flashK = 1;
    this.dirty = true;
  }

  /** px per mm at the target depth, current pose. */
  pxPerMm(p: Pose = this.pose) {
    return this.h / (2 * p.dist * TAN);
  }

  private lastApply = 0;
  private applyPose(now = performance.now()) {
    const p = this.pose;
    const c = this.compass;
    // Seconds since the last pose, so easing runs at the same speed at 30, 60 or 240 Hz.
    const dt = this.lastApply ? Math.min(0.1, Math.max(0, (now - this.lastApply) / 1000)) : 1 / 60;
    this.lastApply = now;

    // Pointer parallax (lerp 0.06 per 60 Hz frame)
    const a = 1 - Math.pow(0.94, dt * 60);
    this.pointer.lx += (this.pointer.x - this.pointer.lx) * a;
    this.pointer.ly += (this.pointer.y - this.pointer.ly) * a;
    const par = this.calm ? 0 : 7 * D2R * p.parallax;

    c.root.position.set(0, p.drop, 0);
    c.root.rotation.set(
      p.pitch + this.pointer.ly * par,
      p.yaw + this.pointer.lx * par + this.extra.spin + this.extra.flip + this.extra.drag,
      p.roll,
      'YXZ',
    );
    c.root.scale.setScalar(p.scale);
    const t = (now - this.t0) / 1000;
    c.sway.rotation.z = p.swing + (this.calm ? 0 : p.sway) * 2.2 * D2R * Math.sin((t * Math.PI * 2) / 6.5);
    const f = this.followNow();
    c.dot.position.set(this.dotLean.x * f, this.dotLean.y * f, 0);
    c.setLid(p.lid);
    c.chain.setLayout(p.layout);
    this.mats.setDotFlat(p.dotFlat);
    this.mats.setCrystalPresence(p.crystal);
    c.crystal.visible = p.crystal > 0.001;

    // Camera: looks straight down -Z at the target; a lens shift puts the target at (sx, sy).
    const cam = this.camera;
    cam.position.set(p.tx, p.ty, p.tz + p.dist);
    cam.rotation.set(0, 0, 0);
    cam.near = Math.max(0.05, p.dist * 0.08);
    cam.far = p.dist + 900;
    cam.updateProjectionMatrix();
    const e = cam.projectionMatrix.elements;
    e[8] = -(2 * p.sx - 1);
    e[9] = -(1 - 2 * p.sy);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

    // Lights
    this.flashK = Math.max(0, this.flashK - dt / 0.3);
    this.key.intensity = 1.2 * this.keyGain + 5 * Math.sin(this.flashK * Math.PI) * (this.flashK > 0 ? 1 : 0);
    if (p.sweep >= 0 && p.sweep <= 1) {
      c.root.updateMatrixWorld(true);
      c.lidFace.getWorldPosition(this.tmp);
      this.sweepLight.position.set(this.tmp.x - 34 + 68 * p.sweep, this.tmp.y + 10, this.tmp.z + 26);
      this.sweepLight.intensity = 3.2 * Math.sin(Math.PI * p.sweep);
    } else this.sweepLight.intensity = 0;
  }

  private changed() {
    const a = this.pose, b = this.rendered;
    for (const k in a) if (Math.abs(a[k as keyof Pose] - b[k as keyof Pose]) > 1e-5) return true;
    return false;
  }

  /** The dot follows only while the lid is open far enough to see it. */
  private followNow() {
    const p = this.pose;
    const x = Math.min(1, Math.max(0, (p.lid - 15) / 85));
    return p.follow * x * x * (3 - 2 * x);
  }

  /**
   * The dot leans toward the pointer: far away it rests near the rim on the pointer's side,
   * over the dial it slides under the pointer. A lightly underdamped spring gives it the
   * weight of a bead; in calm mode it is overdamped (no bounce). Returns true while moving.
   */
  private stepDot(now: number) {
    const d = this.dotLean;
    const dt = Math.min(1 / 20, Math.max(0, (now - d.t) / 1000));
    d.t = now;
    if (this.followNow() <= 0.001) {
      // Not visible as leaned (the drawn offset is lean x follow = 0): rest at the centre at once.
      d.x = d.y = d.vx = d.vy = 0;
      return false;
    }
    let gx = 0, gy = 0;
    if (this.pointer.seen) {
      const c = this.caseScreen();
      const ppm = this.pxPerMm() * this.pose.scale;
      const dx = (this.pointer.px - c.x) / ppm;
      const dy = -(this.pointer.py - c.y) / ppm;
      const dist = Math.hypot(dx, dy);
      if (dist > 1e-3) {
        const r = DOT_REACH * Math.tanh((dist * 0.7) / DOT_REACH);
        // The flipped (back) side mirrors x; the dot is hidden then, but keep it consistent.
        gx = (dx / dist) * r;
        gy = (dy / dist) * r;
      }
    }
    const k = this.calm ? 50 : 110;
    const damp = 2 * Math.sqrt(k) * (this.calm ? 1.15 : 0.5);
    // Two half steps keep the spring stable at low frame rates.
    for (let i = 0; i < 2; i++) {
      const h = dt / 2;
      d.vx += (k * (gx - d.x) - damp * d.vx) * h;
      d.vy += (k * (gy - d.y) - damp * d.vy) * h;
      d.x += d.vx * h;
      d.y += d.vy * h;
    }
    // The spring may overshoot; never past the dial's edge (17.55 - dot 2.1, less a margin).
    const r = Math.hypot(d.x, d.y);
    if (r > DOT_LIMIT) {
      const nx = d.x / r, ny = d.y / r;
      d.x = nx * DOT_LIMIT;
      d.y = ny * DOT_LIMIT;
      const out = d.vx * nx + d.vy * ny;
      if (out > 0) { d.vx -= out * nx; d.vy -= out * ny; }
    }
    const moving = Math.abs(gx - d.x) + Math.abs(gy - d.y) > 0.004 || Math.abs(d.vx) + Math.abs(d.vy) > 0.004;
    if (!moving) { d.x = gx; d.y = gy; d.vx = 0; d.vy = 0; }
    return moving;
  }

  /** Called every animation frame. Renders only when something changed. */
  frame(now: number) {
    if (!this.enabled || document.hidden) {
      this.dotLean.t = now;
      return;
    }
    const lean = this.stepDot(now);
    const idle = !this.calm && this.pose.sway > 0.001;
    const px = Math.abs(this.pointer.x - this.pointer.lx) + Math.abs(this.pointer.y - this.pointer.ly);
    const moving = (!this.calm && this.pose.parallax > 0 && px > 0.0005) || lean;
    const ex = this.extra.spin + this.extra.flip + this.extra.drag;
    if (!(this.dirty || idle || moving || this.flashK > 0 || this.changed() || ex !== this.lastExtra)) {
      this.quality.gap();
      return;
    }
    this.lastExtra = ex;
    this.dirty = false;
    this.applyPose(now);
    this.renderer.render(this.scene, this.camera);
    copyPose(this.pose, this.rendered);
    this.quality.sample(now);
  }
  private lastExtra = 0;

  /** Screen position (CSS px) of a point in body space. */
  project(local: THREE.Vector3, out = { x: 0, y: 0 }) {
    this.compass.root.updateMatrixWorld(true);
    this.tmp.copy(local);
    this.compass.body.localToWorld(this.tmp);
    this.tmp.project(this.camera);
    out.x = (this.tmp.x * 0.5 + 0.5) * this.w;
    out.y = (-this.tmp.y * 0.5 + 0.5) * this.h;
    return out;
  }

  /** The enamel dot on screen: centre and radius in CSS px. */
  dotScreen() {
    const dot = this.compass.dot.position;
    const c = this.project(this.tmp2.set(dot.x, dot.y, DOT_APEX_Z * 0.5), { x: 0, y: 0 });
    const r = 2.1 * this.pose.scale * this.pxPerMm();
    return { x: c.x, y: c.y, r };
  }

  /** The case's tilt on screen from its swing, in degrees clockwise (for text that hangs with it). */
  get tilt() {
    return (-this.compass.sway.rotation.z * 180) / Math.PI;
  }

  /** The case on screen: dial centre and case radius in CSS px. */
  caseScreen() {
    const c = this.project(this.tmp2.set(0, 0, 0), { x: 0, y: 0 });
    return { x: c.x, y: c.y, r: 20 * this.pose.scale * this.pxPerMm() };
  }

  /**
   * Renders one card image from the live model through this same renderer (no second
   * WebGL context): resizes the drawing buffer, renders on --ink, copies, restores.
   */
  async capture(shot: Shot, w: number, h: number, type = 'image/jpeg'): Promise<Blob | null> {
    const saved = copyPose(this.pose, basePose());
    const savedExtra = { ...this.extra };
    const savedPR = this.renderer.getPixelRatio();
    Object.assign(this.extra, { spin: 0, flip: 0, drag: 0 });
    const p = this.pose;
    copyPose(shotPose(shot, w, h), p);
    const savedKey = this.key.position.clone();
    if (shot === 'engraving' || shot === 'dot') this.key.position.set(-400, 60, 90); // raking light
    // Cards sit on ink: lift the studio so matte black still reads as an object.
    const savedEnv = this.scene.environmentIntensity;
    this.scene.environmentIntensity = shot === 'dial' || shot === 'dot' ? 2.2 : 3.4;
    this.keyGain = 2;

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const oldH = this.h, oldW = this.w;
    this.h = h; this.w = w;
    this.renderer.setClearColor(0x0b0b0c, 1);
    this.applyPose();
    if (shot === 'engraving') {
      // Aim at the inside of the open lid.
      this.compass.lidFace.getWorldPosition(this.tmp);
      p.tx = this.tmp.x; p.ty = this.tmp.y; p.tz = this.tmp.z;
      this.applyPose();
    }
    this.renderer.render(this.scene, this.camera);

    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d')!.drawImage(this.canvas, 0, 0, w, h);

    this.renderer.setClearColor(0x000000, 0);
    this.key.position.copy(savedKey);
    this.scene.environmentIntensity = savedEnv;
    this.keyGain = 1;
    this.renderer.setPixelRatio(savedPR);
    this.h = oldH; this.w = oldW;
    copyPose(saved, p);
    Object.assign(this.extra, savedExtra);
    this.resize();
    return new Promise((res) => c.toBlob(res, type, 0.86));
  }

  dispose() {
    this.compass.dispose();
    this.mats.dispose();
    this.scene.environment?.dispose();
    this.mats.crystal.envMap?.dispose();
    this.renderer.dispose();
  }
}

/** Card framings for S5 (and the matching poster files). */
export function shotPose(shot: Shot, w: number, h: number): Pose {
  const p = basePose();
  p.lid = 150;
  const fit = (mm: number) => distFor(mm, 1); // height-based
  switch (shot) {
    case 'dial': // straight down, the dial fills the frame
      p.dist = distFor(35 * 0.92 * (h / w), 1);
      p.crystal = 0;
      break;
    case 'dot': // macro on the red dome at a raking 30 degrees
      p.pitch = -60 * D2R;
      p.yaw = 8 * D2R;
      p.dist = fit(11);
      p.tz = 0.6;
      p.crystal = 0;
      p.sy = 0.55;
      break;
    case 'crystal': // side-on, the dome in profile (lid open and out of the way)
      p.yaw = -72 * D2R;
      p.pitch = 4 * D2R;
      p.dist = fit(30);
      p.ty = 2;
      break;
    case 'case': // three-quarter, lid closed
      p.lid = 0;
      p.yaw = -38 * D2R;
      p.pitch = 16 * D2R;
      p.dist = distFor(62, 1) * Math.max(1, h / w);
      p.ty = 4;
      p.sy = 0.52;
      break;
    case 'crown': // macro from front and above
      p.lid = 0;
      p.pitch = 26 * D2R;
      p.yaw = -14 * D2R;
      p.ty = 26;
      p.tz = -2;
      p.dist = fit(19);
      break;
    case 'chain': { // macro, links running diagonally: the left strand just above the bow
      p.roll = 18 * D2R;
      p.pitch = 8 * D2R;
      // The roll turns the whole pendant, so rotate the strand point (-3.5, 47) with it.
      const x = -3.5, y = 47, c = Math.cos(p.roll), s = Math.sin(p.roll);
      p.tx = x * c - y * s;
      p.ty = x * s + y * c;
      p.tz = -3.7;
      p.dist = fit(14);
      p.crystal = 1;
      break;
    }
    case 'engraving': // inside of the lid in raking light (target set in capture)
      p.yaw = -24 * D2R;
      p.dist = distFor(37.2 * 0.98 * Math.cos(24 * D2R) * (h / w), 1);
      break;
  }
  return p;
}
