import * as THREE from 'three';
import { DEG } from '../lib/math';
import { Chain } from './chain';
import {
  BEZEL_INNER_RADIUS,
  CASE_RADIUS,
  DIAL_RADIUS,
  DOT_HEIGHT,
  DOT_RADIUS,
  PIVOT_Y,
  PIVOT_Z,
} from './dimensions';
import type { Materials } from './materials';
import type { Tier } from './quality';

/** A point on a turned profile: radius from the case's axis, and height along it. */
type ProfilePoint = [radius: number, z: number];

/** Radius of the rounded edge between the case's back and front. */
const EDGE = 3.2;
const BACK_RADIUS = CASE_RADIUS - EDGE;
/** The hinge sits at 9 o'clock, its axis parallel to Y. */
const HINGE = { x: -20.4, z: 3 };

/** The case back is very slightly domed. */
const backZ = (r: number) => -7.3 + 0.45 * (r / BACK_RADIUS) ** 2;

/**
 * The GUIDE Compass, modelled in code. The dial is empty: no needle, no letters, no ticks,
 * only the red enamel dot.
 *
 *   root ─┬─ chain
 *         └─ sway (swings about the jump ring) ── body ── lidPivot ── lid
 */
export class Compass {
  readonly root = new THREE.Group();
  readonly sway = new THREE.Group();
  readonly body = new THREE.Group();
  readonly chain: Chain;
  readonly crystal: THREE.Mesh;
  /** The dot and its shadow, moved together as it leans. */
  readonly dot = new THREE.Group();
  /** The engraved inside of the lid. */
  readonly lidFace: THREE.Mesh;

  private readonly lidPivot = new THREE.Group();
  private readonly lid = new THREE.Group();

  constructor(
    private readonly materials: Materials,
    tier: Tier,
  ) {
    this.buildCase();
    this.buildBezel();
    this.buildCrown();
    this.buildDial();
    this.crystal = this.add(
      cap(BEZEL_INNER_RADIUS, 1.5, 128, 12).translate(0, 0, 1),
      materials.crystal,
    );
    this.crystal.renderOrder = 2;
    this.buildHinge();
    this.lidFace = this.buildLid();

    this.chain = new Chain(materials.chain, tier);
    this.sway.position.set(0, PIVOT_Y, PIVOT_Z);
    this.body.position.copy(this.sway.position).negate();
    this.sway.add(this.body);
    this.root.add(this.chain.mesh, this.sway);
  }

  /** Lid angle in degrees, 0 closed. */
  setLid(degrees: number) {
    this.lidPivot.rotation.y = -degrees * DEG;
  }

  private add(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    parent: THREE.Object3D = this.body,
  ) {
    const mesh = new THREE.Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  }

  private buildCase() {
    const { metal, back, backCut } = this.materials;
    // One smooth profile: from the back, round the pebble edge, up to the bezel's seat.
    const profile: ProfilePoint[] = [
      ...[15, 15.45, 15.9, 16.35].map((r): ProfilePoint => [r, backZ(r)]),
      ...arc(BACK_RADIUS, -3.65, EDGE, -90, 0, 14),
      ...arc(BACK_RADIUS, -2, EDGE, 0, 75.5, 14),
    ];
    this.add(turned(profile), metal);
    this.add(
      turned([
        [BEZEL_INNER_RADIUS, 1.1],
        [BEZEL_INNER_RADIUS, -0.05],
      ]),
      metal,
    );

    // The engraved back continues the same dome and closes the profile's centre.
    const disc = new THREE.CircleGeometry(15.02, 128).rotateY(Math.PI);
    const position = disc.attributes.position;
    for (let i = 0; i < position.count; i++) {
      position.setZ(i, backZ(Math.hypot(position.getX(i), position.getY(i))));
    }
    disc.computeVertexNormals();
    this.add(disc, back);
    this.add(disc, backCut);
  }

  /** Four separate faces rather than one profile, so the polished edges stay crisp. */
  private buildBezel() {
    const outer = 19.2;
    const rim = 18.4;
    const inner = BEZEL_INNER_RADIUS;
    const faces: ProfilePoint[][] = [
      [
        [outer, 0],
        [outer, 1.74],
      ],
      [
        [outer, 1.74],
        [rim, 2.2],
      ],
      [
        [rim, 2.2],
        [inner, 2.2],
      ],
      [
        [inner, 2.2],
        [inner, 1],
      ],
    ];
    for (const face of faces) this.add(turned(face), this.materials.bezel);
  }

  /** The fluted crown on its neck, the bow above it, and the jump ring through the bow. */
  private buildCrown() {
    const { metal, ring } = this.materials;
    this.add(new THREE.CylinderGeometry(1.1, 1.1, 1, 32).translate(0, 20, PIVOT_Z), metal);

    const flutes = 28;
    const crown = new THREE.CylinderGeometry(2.6, 2.6, 3.6, flutes * 6, 1);
    const position = crown.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 1e-3) continue; // the caps' centres
      const groove = (0.5 + 0.5 * Math.cos(flutes * Math.atan2(z, x))) ** 3;
      const k = (r - 0.24 * groove) / r;
      position.setX(i, x * k);
      position.setZ(i, z * k);
    }
    crown.computeVertexNormals();
    this.add(crown.translate(0, 22.2, PIVOT_Z), metal);

    this.add(new THREE.TorusGeometry(4.15, 0.6, 24, 96).translate(0, 27.95, PIVOT_Z), metal);
    this.add(
      new THREE.TorusGeometry(2.15, 0.35, 16, 64).rotateY(Math.PI / 2).translate(0, 33.1, PIVOT_Z),
      ring,
    );
  }

  private buildDial() {
    const { dial, dot, dotShadow } = this.materials;
    this.add(new THREE.CircleGeometry(DIAL_RADIUS, 128), dial);

    // Lit from the top left, so the shadow falls a little down and to the right.
    const shadow = new THREE.CircleGeometry(DOT_RADIUS * 1.75, 48).translate(0.45, -0.45, 0.02);
    this.add(shadow, dotShadow, this.dot).renderOrder = 1;
    this.add(cap(DOT_RADIUS, DOT_HEIGHT, 64, 24), dot, this.dot);
    this.body.add(this.dot);
  }

  /** Three knuckles: the outer two on the case, the middle one on the lid. */
  private buildHinge() {
    const { metal } = this.materials;
    const { x, z } = HINGE;
    for (const y of [-2.4, 2.4]) {
      this.add(new THREE.CylinderGeometry(0.8, 0.8, 2.2, 24).translate(x, y, z), metal);
      this.add(new THREE.BoxGeometry(1.4, 2.2, 1.6).translate(x + 0.6, y, z - 1), metal);
    }
    this.lidPivot.position.set(x, 0, z);
    this.body.add(this.lidPivot);
    this.add(new THREE.CylinderGeometry(0.8, 0.8, 2.4, 24), metal, this.lidPivot);
    this.add(new THREE.BoxGeometry(1.4, 2.4, 1).translate(0.7, 0, -0.5), metal, this.lidPivot);
  }

  /** The domed lid. Its own origin is its centre, with the inner rim at z = 0. */
  private buildLid() {
    const { metal, lidInside, lidCut } = this.materials;
    this.lid.position.set(-HINGE.x, 0, -0.8);
    this.lidPivot.add(this.lid);
    const rim: ProfilePoint[] = [
      [18.6, 0.35],
      [19.2, 0],
      [19.8, 0.45],
      [19.8, 1.2],
      [19.55, 1.6],
    ];
    this.add(turned(rim), metal, this.lid);
    this.add(cap(19.55, 0.8, 128, 10).translate(0, 0, 1.6), metal, this.lid);

    // Faces the dial when closed, and reads upright when open.
    const face = new THREE.CircleGeometry(18.62, 128).rotateY(Math.PI).translate(0, 0, 0.35);
    this.add(face, lidCut, this.lid);
    return this.add(face, lidInside, this.lid);
  }
}

/** Turns a profile around the case's axis, like a lathe. */
function turned(profile: ProfilePoint[]) {
  const points = profile.map(([r, z]) => new THREE.Vector2(r, z));
  return new THREE.LatheGeometry(points, 96).rotateX(Math.PI / 2);
}

/** Profile points along an arc. Angles in degrees. */
function arc(r: number, z: number, radius: number, from: number, to: number, steps: number) {
  return Array.from({ length: steps + 1 }, (_, i): ProfilePoint => {
    const a = (from + ((to - from) * i) / steps) * DEG;
    return [r + radius * Math.cos(a), z + radius * Math.sin(a)];
  });
}

/** A shallow dome: base radius `a` at z = 0, rising `h` toward +Z. */
function cap(a: number, h: number, widthSegments: number, heightSegments: number) {
  const radius = (a * a + h * h) / (2 * h);
  const theta = Math.acos((radius - h) / radius);
  return new THREE.SphereGeometry(radius, widthSegments, heightSegments, 0, Math.PI * 2, 0, theta)
    .rotateX(Math.PI / 2)
    .translate(0, 0, h - radius);
}
