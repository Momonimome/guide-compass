import * as THREE from 'three';
import { clamp01 } from '../lib/math';
import { DOT_RADIUS, DOT_SHADOW_RADIUS } from './dimensions';
import type { Tier } from './quality';
import {
  contactShadowTexture,
  dialTexture,
  engravedImage,
  engravedText,
  engravingTextures,
  sunrayTexture,
} from './textures';

export type FinishId = 'black' | 'silver' | 'gunmetal';

interface Finish {
  color: string;
  metalness: number;
  roughness: number;
  /** Bare metal showing where the finish is cut away. */
  cut: string;
  chain: string;
}

/**
 * Black is a coating, so engraving through it bares bright steel. The two metal finishes are
 * solid, so their cuts are darkened instead, as an engraver would fill them.
 */
export const FINISHES: Readonly<Record<FinishId, Finish>> = {
  black: { color: '#1E1E20', metalness: 0.5, roughness: 0.4, cut: '#B4B1A9', chain: '#3A3A3C' },
  silver: { color: '#CFCFCD', metalness: 1, roughness: 0.28, cut: '#3B3A38', chain: '#7A7873' },
  gunmetal: { color: '#71747A', metalness: 1, roughness: 0.36, cut: '#1D1E20', chain: '#7A7873' },
};

/** Must match --red in tokens.css: in S4 the 3D dot hands over to a DOM circle of this red. */
const RED = '#D4121A';
/** The enamel under the studio lights, held back so that it still reads as RED. */
const LIT_RED = 0.74;

/** Diameters of the two engraved faces, in mm. */
const LID_FACE = 37.2;
const BACK_FACE = 30;

/** The bezel is polished a step beyond the case. */
const BEZEL_POLISH = 0.12;

export class Materials {
  readonly metal: THREE.MeshStandardMaterial;
  readonly bezel: THREE.MeshStandardMaterial;
  readonly lidInside: THREE.MeshStandardMaterial;
  readonly back: THREE.MeshStandardMaterial;
  /** The cut letters: a second skin over the face, visible only through the engraving. */
  readonly lidCut: THREE.MeshStandardMaterial;
  readonly backCut: THREE.MeshStandardMaterial;
  readonly dial: THREE.MeshPhysicalMaterial;
  readonly dot: THREE.MeshPhysicalMaterial;
  readonly dotShadow: THREE.MeshBasicMaterial;
  readonly crystal: THREE.MeshStandardMaterial;
  readonly chain: THREE.MeshStandardMaterial;
  readonly ring: THREE.MeshStandardMaterial;

  constructor(logo: HTMLImageElement | null, tier: Tier, maxAnisotropy: number) {
    const low = tier === 'low';
    const faceSize = low ? 512 : 1024;

    this.metal = new THREE.MeshStandardMaterial();
    this.bezel = new THREE.MeshStandardMaterial();

    const lid = engravingTextures(faceSize, engravedText('LOOK WITHIN', LID_FACE, 2.9, 0.26));
    this.lidInside = new THREE.MeshStandardMaterial({ bumpMap: lid.bump, bumpScale: 2 });
    this.lidCut = engravedSkin(lid.mask);

    const back = engravingTextures(
      faceSize,
      logo ? engravedImage(logo, BACK_FACE, 22) : engravedText('GUIDE', BACK_FACE, 6),
    );
    this.back = new THREE.MeshStandardMaterial({ bumpMap: back.bump, bumpScale: 2 });
    this.backCut = engravedSkin(back.mask);

    // The low tier skips the sunray sheen: anisotropy is the costliest part of this shader.
    this.dial = new THREE.MeshPhysicalMaterial({
      map: dialTexture(low ? 1024 : 2048),
      metalness: 0.7,
      roughness: 0.46,
      ...(low ? {} : { anisotropy: 0.55, anisotropyMap: sunrayTexture(256) }),
    });

    // Never tone mapped, so the flattened dot is exactly RED on screen.
    this.dot = new THREE.MeshPhysicalMaterial({
      color: RED,
      roughness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      emissive: RED,
      emissiveIntensity: 0,
      toneMapped: false,
    });
    this.dotShadow = new THREE.MeshBasicMaterial({
      color: '#08080A',
      alphaMap: contactShadowTexture(256, DOT_RADIUS / DOT_SHADOW_RADIUS),
      transparent: true,
      depthWrite: false,
    });

    // The crystal is thin and clear, so all it shows is reflections. A black, polished
    // surface blended additively draws exactly those. Real transmission would render the whole
    // scene a second time for the same picture.
    this.crystal = new THREE.MeshStandardMaterial({
      color: '#000000',
      metalness: 0,
      roughness: 0.14,
      envMapIntensity: 0.8,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // White: each link carries its own tint as an instance colour.
    this.chain = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.46 });
    this.ring = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.42 });

    for (const texture of [this.dial.map, lid.bump, lid.mask, back.bump, back.mask]) {
      if (texture) texture.anisotropy = maxAnisotropy;
    }
    this.setFinish('black');
  }

  setFinish(id: FinishId) {
    const { color, metalness, roughness, cut, chain } = FINISHES[id];
    for (const material of [this.metal, this.bezel, this.lidInside, this.back]) {
      material.color.set(color);
      material.metalness = metalness;
      material.roughness = roughness;
    }
    this.bezel.roughness = roughness - BEZEL_POLISH;
    this.lidCut.color.set(cut);
    this.backCut.color.set(cut);
    this.ring.color.set(chain);
  }

  /** 0 is the glossy dome; 1 is flat, unlit RED, matching the DOM circle that replaces it. */
  setDotFlat(k: number) {
    const lit = 1 - k;
    this.dot.color.set(RED).multiplyScalar(lit * LIT_RED);
    this.dot.emissiveIntensity = k;
    this.dot.specularIntensity = lit;
    this.dot.roughness = 0.08 + 0.9 * k;
    // Never exactly 0: that would switch clearcoat off and compile a new shader mid-scroll.
    this.dot.clearcoat = Math.max(1e-3, lit);
    this.dotShadow.opacity = lit;
  }

  /** Strength of the crystal's reflections. They fade out before the camera passes through. */
  setCrystal(k: number) {
    this.crystal.opacity = clamp01(k);
  }
}

function engravedSkin(mask: THREE.Texture) {
  return new THREE.MeshStandardMaterial({
    alphaMap: mask,
    metalness: 0.9,
    roughness: 0.42,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}
