import * as THREE from 'three';
import { clamp, clamp01 } from '../lib/math';
import { type Point, strands } from './chain-path';
import type { Tier } from './quality';

const LINKS_PER_STRAND = 142;
/** Distance between links along the chain, in mm. */
const PITCH = 1.9;
/** One link: an oval ring, measured along the centre of its wire. */
const LINK = { halfLength: 1.3, halfWidth: 0.85, wireRadius: 0.225 };
/** Each link's lightness varies by up to this share, so the chain looks unevenly worn. */
const WEAR = 0.06;

/** The centre line of one link's wire, as a closed curve along X. */
const oval = new THREE.CatmullRomCurve3(
  Array.from({ length: 32 }, (_, i) => {
    const angle = (i / 32) * Math.PI * 2;
    return new THREE.Vector3(
      LINK.halfLength * Math.cos(angle),
      LINK.halfWidth * Math.sin(angle),
      0,
    );
  }),
  true,
);

function linkGeometry(tier: Tier) {
  const [around, across] = tier === 'low' ? [16, 6] : [28, 10];
  return new THREE.TubeGeometry(oval, around, LINK.wireRadius, across, true);
}

/**
 * The chain: one instanced mesh of oval links, every second one turned a quarter about the
 * chain's axis. Links sit at a fixed pitch along the curve, so they stay rigid whatever shape
 * the chain takes.
 */
export class Chain {
  readonly mesh: THREE.InstancedMesh;
  private layout = -1;
  private readonly wear: number[];
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly tangent = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private readonly binormal = new THREE.Vector3();
  private readonly facing = new THREE.Vector3();
  private readonly across = new THREE.Vector3();

  constructor(material: THREE.Material, tier: Tier) {
    const count = LINKS_PER_STRAND * 2;
    this.mesh = new THREE.InstancedMesh(linkGeometry(tier), material, count);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // A small seeded generator: the same wear on every visit and in every poster.
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    this.wear = Array.from({ length: count }, () => (random() * 2 - 1) * WEAR);
    this.setLayout(0);
  }

  setTier(tier: Tier) {
    this.mesh.geometry.dispose();
    this.mesh.geometry = linkGeometry(tier);
  }

  setColor(hex: string) {
    const hsl = new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 });
    const color = new THREE.Color();
    this.wear.forEach((wear, i) => {
      this.mesh.setColorAt(i, color.setHSL(hsl.h, hsl.s, clamp01(hsl.l * (1 + wear))));
    });
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /** 0 hanging, 1 in line. Links are placed again only when the layout changes. */
  setLayout(k: number) {
    const layout = clamp01(k);
    if (Math.abs(layout - this.layout) < 1e-4) return;
    this.layout = layout;
    strands(layout).forEach((points, strand) => {
      this.placeLinks(points, strand * LINKS_PER_STRAND);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private placeLinks(points: Point[], firstIndex: number) {
    const { matrix, position, tangent, normal, binormal, facing, across } = this;
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
    );
    const length = curve.getLength();
    // The normal is carried along the curve, so links never twist. It starts facing +Z: the
    // first link passes through the jump ring.
    normal.set(0, 0, 1);
    for (let i = 0; i < LINKS_PER_STRAND; i++) {
      const s = i * PITCH;
      const u = clamp(s / length, 0, 1);
      curve.getPointAt(u, position);
      curve.getTangentAt(u, tangent);
      if (s > length) position.addScaledVector(tangent, s - length); // straight on past the end
      normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
      binormal.crossVectors(tangent, normal).normalize();
      facing.copy(i % 2 === 0 ? normal : binormal);
      across.crossVectors(facing, tangent).normalize();
      matrix.makeBasis(tangent, across, facing).setPosition(position);
      this.mesh.setMatrixAt(firstIndex + i, matrix);
    }
  }
}
