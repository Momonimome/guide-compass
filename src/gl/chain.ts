import * as THREE from 'three';

/*
 * The chain: one InstancedMesh of oval torus links. Every second link is turned
 * 90 degrees about the chain axis. Links are placed by arc length at a fixed pitch,
 * so they are rigid: they never stretch, whatever curve they follow.
 *
 * Two layouts, blended by one number:
 *   0 = pendant: two strands rise from the jump ring in a narrow V.
 *   1 = line (S6): both strands laid out together along +Y in local space
 *       (horizontal on screen once the pendant is rolled 90 degrees), 6 mm of sag.
 */

const PITCH = 1.9;
const A = 1.3; // half centre-line length (link 2.6 long)
const B = 0.85; // half centre-line width (link 1.7 wide)
const WIRE_R = 0.225; // wire 0.45
export const LINKS_PER_STRAND = 142;
const START_Y = 35.2; // first link hooks through the jump ring

class OvalCurve extends THREE.Curve<THREE.Vector3> {
  constructor() {
    super();
  }
  override getPoint(t: number, target = new THREE.Vector3()) {
    const a = t * Math.PI * 2;
    return target.set(A * Math.cos(a), B * Math.sin(a), 0);
  }
}

function linkGeometry(low: boolean) {
  return low
    ? new THREE.TubeGeometry(new OvalCurve(), 8, WIRE_R, 5, true)
    : new THREE.TubeGeometry(new OvalCurve(), 28, WIRE_R, 10, true);
}

type P = [number, number, number];

// Pendant strand (right). The left strand mirrors x.
const PENDANT_R: P[] = [
  [0, START_Y, -1.8], [0.6, 38.6, -1.8], [3.2, 45, -1.9], [8.5, 55, -2.0], [16, 67, -2.2],
  [26, 84, -2.4], [42, 112, -2.6], [64, 152, -2.8], [92, 205, -3.0], [124, 262, -3.2], [150, 310, -3.4],
];

// Line layout: straight up +Y, sagging 6 mm toward local -X (screen down after the 90 degree roll).
function lineStrand(z: number): P[] {
  const pts: P[] = [];
  const n = PENDANT_R.length;
  const len = 290;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const zz = i === 0 ? (z > -2.8 ? -1.8 : -3.8) : z;
    pts.push([-6 * Math.sin(Math.PI * Math.min(1, t * 1.08)), START_Y + t * len, zz]);
  }
  return pts;
}
const LINE_R = lineStrand(-1.5);
const LINE_L = lineStrand(-4.1);
const PENDANT_L: P[] = PENDANT_R.map(([x, y, z]) => [-x, y, -5.6 - z]);

export class Chain {
  readonly mesh: THREE.InstancedMesh;
  private blend = -1;
  private variation: number[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly v = {
    p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3(),
    z: new THREE.Vector3(), y: new THREE.Vector3(), tmp: new THREE.Vector3(),
  };

  constructor(material: THREE.Material, low: boolean) {
    const count = LINKS_PER_STRAND * 2;
    this.mesh = new THREE.InstancedMesh(linkGeometry(low), material, count);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Seeded lightness variation of up to 6% per link, so the links look unevenly worn.
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) this.variation.push((rnd() * 2 - 1) * 0.06);
    this.setColor('#3A3A3C');
    this.setLayout(0);
  }

  setLow(low: boolean) {
    this.mesh.geometry.dispose();
    this.mesh.geometry = linkGeometry(low);
  }

  setColor(hex: string) {
    const base = new THREE.Color(hex);
    const c = new THREE.Color();
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);
    for (let i = 0; i < this.variation.length; i++) {
      c.setHSL(hsl.h, hsl.s, THREE.MathUtils.clamp(hsl.l * (1 + this.variation[i]), 0, 1));
      this.mesh.setColorAt(i, c);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /** k: 0 pendant, 1 line. Recomputes link transforms only when it changes. */
  setLayout(k: number) {
    k = THREE.MathUtils.clamp(k, 0, 1);
    if (Math.abs(k - this.blend) < 1e-4) return;
    this.blend = k;
    // Depth moves first so the two strands never pass through each other while they converge.
    const kz = Math.min(1, k * 1.6);
    const blendPts = (a: P[], b: P[]) =>
      a.map((pa, i) => new THREE.Vector3(
        pa[0] + (b[i][0] - pa[0]) * k,
        pa[1] + (b[i][1] - pa[1]) * k,
        pa[2] + (b[i][2] - pa[2]) * kz,
      ));
    this.place(new THREE.CatmullRomCurve3(blendPts(PENDANT_R, LINE_R), false, 'centripetal'), 0);
    this.place(new THREE.CatmullRomCurve3(blendPts(PENDANT_L, LINE_L), false, 'centripetal'), LINKS_PER_STRAND);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private place(curve: THREE.CatmullRomCurve3, offset: number) {
    const { p, t, n, b, z, y, tmp } = this.v;
    const len = curve.getLength();
    // Parallel-transport frame, starting with the link plane facing +Z (through the jump ring).
    n.set(0, 0, 1);
    for (let i = 0; i < LINKS_PER_STRAND; i++) {
      const s = i * PITCH;
      if (s <= len) {
        const u = s / len;
        curve.getPointAt(u, p);
        curve.getTangentAt(u, t);
      } else {
        curve.getPointAt(1, p);
        curve.getTangentAt(1, t);
        p.addScaledVector(t, s - len);
      }
      n.addScaledVector(t, -n.dot(t)).normalize();
      if (n.lengthSq() < 1e-6) n.set(1, 0, 0);
      b.crossVectors(t, n).normalize();
      z.copy(i % 2 === 0 ? n : b);
      y.crossVectors(z, t).normalize();
      this.m.makeBasis(t, y, tmp.copy(z));
      this.m.setPosition(p);
      this.mesh.setMatrixAt(offset + i, this.m);
    }
  }

  /** A point on strand R at arc length s (local space), for framing. */
  static linePoint(s: number, out: THREE.Vector3) {
    const len = 290;
    const t = THREE.MathUtils.clamp(s / len, 0, 1);
    return out.set(-6 * Math.sin(Math.PI * Math.min(1, t * 1.08)), START_Y + s, -2.8);
  }
}
