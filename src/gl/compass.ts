import * as THREE from 'three';
import type { Materials } from './materials';
import { Chain } from './chain';

/*
 * The GUIDE Compass, modelled in code. 1 unit = 1 mm.
 * Origin: centre of the dial face. Dial faces +Z. Bow at +Y. 40 mm size (35 mm = scale 0.875).
 * The dial is empty: no needle, no letters, no ticks. One red enamel dot at the centre.
 */

const SEG = 96;
export const J = new THREE.Vector3(0, 35.25, -2.8); // top of the jump ring: the sway pivot
export const CASE_TOP_Y = 32.7; // top of the bow
export const CASE_BOTTOM_Y = -20;
export const DOT_APEX_Z = 1.3;

type RZ = [number, number];

function lathe(points: RZ[], segments = SEG) {
  const g = new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), segments);
  g.rotateX(Math.PI / 2); // lathe axis Y -> Z
  return g;
}

function arc(cr: number, cz: number, rad: number, a0: number, a1: number, n: number): RZ[] {
  const out: RZ[] = [];
  for (let i = 0; i <= n; i++) {
    const a = THREE.MathUtils.degToRad(a0 + ((a1 - a0) * i) / n);
    out.push([cr + rad * Math.cos(a), cz + rad * Math.sin(a)]);
  }
  return out;
}

/** Spherical cap of base radius a and height h, apex on +Z, base at z = 0. */
function cap(a: number, h: number, wSeg: number, hSeg: number) {
  const R = (a * a + h * h) / (2 * h);
  const theta = Math.acos((R - h) / R);
  const g = new THREE.SphereGeometry(R, wSeg, hSeg, 0, Math.PI * 2, 0, theta);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, -(R - h));
  return g;
}

const backZ = (r: number) => -7.3 + 0.45 * (r / 16.8) ** 2; // gently domed back

export class Compass {
  readonly root = new THREE.Group(); // pose: position, rotation, scale
  readonly sway = new THREE.Group(); // pendulum about the jump ring
  readonly body = new THREE.Group();
  readonly lidPivot = new THREE.Group();
  readonly lid = new THREE.Group();
  readonly dot: THREE.Mesh;
  readonly crystal: THREE.Mesh;
  readonly lidFace: THREE.Mesh;
  readonly chain: Chain;
  private geos: THREE.BufferGeometry[] = [];

  constructor(private mats: Materials, low: boolean) {
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = this.body) => {
      this.geos.push(geo);
      const m = new THREE.Mesh(geo, mat);
      parent.add(m);
      return m;
    };

    // Case body: one smooth lathe from the domed back, round the pebble edge (radius 3.2), to the bezel seat.
    const profile: RZ[] = [];
    for (let r = 15; r <= 16.8001; r += 0.45) profile.push([r, backZ(r)]);
    profile.push(...arc(16.8, -3.65, 3.2, -90, 0, 14).slice(1));
    profile.push([20, -2.0]);
    profile.push(...arc(16.8, -2.0, 3.2, 0, 75.5, 14).slice(1));
    add(lathe(profile), mats.finish);
    add(lathe([[17.6, 1.098], [17.6, -0.05]]), mats.finish); // inner wall under the bezel

    // Bezel: 38.4 outer, 35.2 inner, 1.0 high above the case, 30 degree polished chamfer. Separate faces keep the edges crisp.
    add(lathe([[19.2, 0.0], [19.2, 1.738]]), mats.bezel);
    add(lathe([[19.2, 1.738], [18.4, 2.2]]), mats.bezel);
    add(lathe([[18.4, 2.2], [17.6, 2.2]]), mats.bezel);
    add(lathe([[17.6, 2.2], [17.6, 1.0]]), mats.bezel);

    // Back: engraved disc that continues the dome (fills the lathe's centre).
    const back = new THREE.CircleGeometry(15.02, 128);
    back.rotateY(Math.PI);
    const pos = back.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, backZ(Math.hypot(x, y)));
    }
    back.computeVertexNormals();
    add(back, mats.back);

    // Dial: flat disc, 35 mm, recessed 2.2 below the bezel top (z = 0).
    add(new THREE.CircleGeometry(17.55, 128), mats.dial);

    // Dot: glossy red enamel dome, 4.2 wide, 1.3 high.
    this.dot = add(cap(2.1, DOT_APEX_Z, 64, 24), mats.dot);

    // Crystal: thin spherical cap, 35.2 wide, 1.5 dome, seated inside the bezel.
    const crystalGeo = cap(17.6, 1.5, 128, 12);
    crystalGeo.translate(0, 0, 1.0);
    this.crystal = add(crystalGeo, low ? mats.crystalLow : mats.crystal);
    this.crystal.renderOrder = 2;

    // Crown: 28 flutes, 5.2 wide, 3.6 high, on a short neck at 12 o'clock.
    add(new THREE.CylinderGeometry(1.1, 1.1, 1.0, 32).translate(0, 20.0, -2.8), mats.finish);
    const crown = new THREE.CylinderGeometry(2.6, 2.6, 3.6, 168, 1);
    const cp = crown.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), z = cp.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 1e-3) continue;
      const a = Math.atan2(z, x);
      const groove = Math.pow(0.5 + 0.5 * Math.cos(28 * a), 3);
      const k = (r - 0.24 * groove) / r;
      cp.setX(i, x * k);
      cp.setZ(i, z * k);
    }
    crown.computeVertexNormals();
    crown.translate(0, 22.2, -2.8);
    add(crown, mats.finish);

    // Bow: torus above the crown, in the XY plane (9.5 outer, tube 1.2).
    add(new THREE.TorusGeometry(4.15, 0.6, 24, 96).translate(0, 27.95, -2.8), mats.finish);
    // Jump ring through the bow, in the YZ plane (5 outer, tube 0.7).
    add(new THREE.TorusGeometry(2.15, 0.35, 16, 64).rotateY(Math.PI / 2).translate(0, 33.1, -2.8), mats.ring);

    // Hinge at 9 o'clock: three knuckles, axis parallel to Y, 1.6 wide, 7 long in total.
    const hingeX = -20.4, hingeZ = 3.0;
    for (const y of [-2.4, 2.4]) {
      add(new THREE.CylinderGeometry(0.8, 0.8, 2.2, 24).translate(hingeX, y, hingeZ), mats.finish);
      add(new THREE.BoxGeometry(1.4, 2.2, 1.6).translate(hingeX + 0.6, y, hingeZ - 1.0), mats.finish);
    }
    this.lidPivot.position.set(hingeX, 0, hingeZ);
    this.body.add(this.lidPivot);
    add(new THREE.CylinderGeometry(0.8, 0.8, 2.4, 24), mats.finish, this.lidPivot);
    add(new THREE.BoxGeometry(1.4, 2.4, 1.0).translate(0.7, 0, -0.5), mats.finish, this.lidPivot);

    // Lid: domed disc, 39.6 wide, 1.6 thick, 0.8 dome. Local origin = lid centre, inner rim plane z = 0.
    this.lid.position.set(-hingeX, 0, -0.8);
    this.lidPivot.add(this.lid);
    add(lathe([[18.6, 0.35], [19.2, 0.0], [19.8, 0.45], [19.8, 1.2], [19.55, 1.6]]), mats.finish, this.lid);
    add(cap(19.55, 0.8, 128, 10).translate(0, 0, 1.6), mats.finish, this.lid);
    const face = new THREE.CircleGeometry(18.62, 128);
    face.rotateY(Math.PI); // faces the dial when closed; reads upright when open
    face.translate(0, 0, 0.35);
    this.lidFace = add(face, mats.lidInner, this.lid);

    // Hierarchy: root > [chain, sway(J) > body(-J)]
    this.chain = new Chain(mats.chain, low);
    this.root.add(this.chain.mesh);
    this.sway.position.copy(J);
    this.body.position.copy(J).negate();
    this.sway.add(this.body);
    this.root.add(this.sway);
  }

  setLid(deg: number) {
    this.lidPivot.rotation.y = -THREE.MathUtils.degToRad(deg);
  }

  setLow(low: boolean) {
    this.crystal.material = low ? this.mats.crystalLow : this.mats.crystal;
    this.chain.setLow(low);
  }

  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.chain.mesh.geometry.dispose();
    this.chain.mesh.dispose();
  }
}
