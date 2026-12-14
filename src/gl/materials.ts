import * as THREE from 'three';

export type FinishId = 'black' | 'silver' | 'gunmetal';

export const FINISHES: Record<FinishId, { color: string; metalness: number; roughness: number; chain: string }> = {
  black: { color: '#1C1C1E', metalness: 0.45, roughness: 0.42, chain: '#3A3A3C' },
  silver: { color: '#CFCFCD', metalness: 1.0, roughness: 0.28, chain: '#7A7873' },
  gunmetal: { color: '#71747A', metalness: 1.0, roughness: 0.36, chain: '#7A7873' },
};

const RED = '#D4121A';
const DIAL_LIGHT = '#96989B';
const DIAL_DARK = '#47494C';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** Dial: radial gradient (light centre, dark edge) plus 720 one-pixel radial strokes at 4% alpha. No marks. */
function dialTexture(size: number): THREE.CanvasTexture {
  const [c, x] = canvas(size, size);
  const r = size / 2;
  const g = x.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, DIAL_LIGHT);
  g.addColorStop(0.35, '#86888B');
  g.addColorStop(1, DIAL_DARK);
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  x.lineWidth = 1;
  for (let i = 0; i < 720; i++) {
    const a = (i / 720) * Math.PI * 2;
    x.strokeStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    x.beginPath();
    x.moveTo(r + Math.cos(a) * 2, r + Math.sin(a) * 2);
    x.lineTo(r + Math.cos(a) * r, r + Math.sin(a) * r);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Engraving canvases. White = surface, black = cut. Returns [bump, colour] textures. */
function engraving(size: number, faceDiameterMm: number, draw: (x: CanvasRenderingContext2D, pxPerMm: number) => void) {
  const [c, x] = canvas(size, size);
  x.fillStyle = '#fff';
  x.fillRect(0, 0, size, size);
  x.fillStyle = '#000';
  draw(x, size / faceDiameterMm);
  const bump = new THREE.CanvasTexture(c);
  bump.colorSpace = THREE.NoColorSpace;
  bump.anisotropy = 8;
  // Colour map: cuts read slightly darker, as a real cut catches less light.
  const [c2, x2] = canvas(size, size);
  x2.fillStyle = '#fff';
  x2.fillRect(0, 0, size, size);
  x2.globalAlpha = 0.5;
  x2.drawImage(c, 0, 0);
  const color = new THREE.CanvasTexture(c2);
  color.colorSpace = THREE.SRGBColorSpace;
  color.anisotropy = 8;
  return { bump, color };
}

function drawSpacedText(x: CanvasRenderingContext2D, text: string, cx: number, cy: number, spacing: number) {
  const widths = [...text].map((ch) => x.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (text.length - 1);
  let px = cx - total / 2;
  x.textBaseline = 'middle';
  [...text].forEach((ch, i) => {
    x.fillText(ch, px, cy);
    px += widths[i] + spacing;
  });
}

export async function loadLogoImage(svgText: string | null): Promise<HTMLImageElement | null> {
  if (!svgText) return null;
  const black = svgText.replace(/fill="currentColor"/g, 'fill="#000"');
  const url = URL.createObjectURL(new Blob([black], { type: 'image/svg+xml' }));
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export class Materials {
  finish: THREE.MeshPhysicalMaterial;
  bezel: THREE.MeshPhysicalMaterial;
  lidInner: THREE.MeshPhysicalMaterial;
  back: THREE.MeshPhysicalMaterial;
  dial: THREE.MeshPhysicalMaterial;
  dot: THREE.MeshPhysicalMaterial;
  crystal: THREE.MeshPhysicalMaterial;
  crystalLow: THREE.MeshBasicMaterial;
  chain: THREE.MeshStandardMaterial;
  ring: THREE.MeshStandardMaterial;
  private textures: THREE.Texture[] = [];

  constructor(logo: HTMLImageElement | null, maxAniso: number) {
    const f = FINISHES.black;
    this.finish = new THREE.MeshPhysicalMaterial({ color: f.color, metalness: f.metalness, roughness: f.roughness });
    this.bezel = new THREE.MeshPhysicalMaterial({ color: f.color, metalness: f.metalness, roughness: f.roughness - 0.1 });

    // Inside of the lid: LOOK WITHIN, Anton, cap height 2.6 mm, letter-spacing 0.3em, centred.
    const lid = engraving(1024, 37.2, (x, ppm) => {
      const capPx = 2.6 * ppm;
      const fontPx = capPx / 0.735; // Anton cap height is ~0.735em
      x.font = `400 ${fontPx}px Anton`;
      drawSpacedText(x, 'LOOK WITHIN', 512, 512, fontPx * 0.3);
    });
    this.lidInner = new THREE.MeshPhysicalMaterial({
      color: f.color, metalness: f.metalness, roughness: f.roughness,
      bumpMap: lid.bump, bumpScale: 2.2, map: lid.color,
    });

    // Back: the GUIDE logo rasterised 22 mm wide, or the word GUIDE in Anton.
    const back = engraving(1024, 30, (x, ppm) => {
      const w = 22 * ppm;
      if (logo && logo.naturalWidth) {
        const h = (w * logo.naturalHeight) / logo.naturalWidth;
        x.drawImage(logo, 512 - w / 2, 512 - h / 2, w, h);
      } else {
        x.font = `400 ${w / 2.35}px Anton`;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('GUIDE', 512, 512);
      }
    });
    this.back = new THREE.MeshPhysicalMaterial({
      color: f.color, metalness: f.metalness, roughness: f.roughness,
      bumpMap: back.bump, bumpScale: 2.2, map: back.color,
    });

    const dialTex = dialTexture(2048);
    dialTex.anisotropy = maxAniso;
    this.dial = new THREE.MeshPhysicalMaterial({ map: dialTex, metalness: 0.6, roughness: 0.5 });

    // The dot is never tone mapped, so its red stays #D4121A and can be matched exactly by the DOM red in S4.
    this.dot = new THREE.MeshPhysicalMaterial({
      color: RED, metalness: 0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03,
      emissive: RED, emissiveIntensity: 0, toneMapped: false,
    });

    this.crystal = new THREE.MeshPhysicalMaterial({
      color: '#ffffff', metalness: 0, roughness: 0, transmission: 1, ior: 1.5, thickness: 1,
      transparent: false, specularIntensity: 0.55, envMapIntensity: 0.75,
    });
    this.crystalLow = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, depthWrite: false });

    this.chain = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.5 });
    this.ring = new THREE.MeshStandardMaterial({ color: f.chain, metalness: 1, roughness: 0.45 });

    this.textures.push(lid.bump, lid.color, back.bump, back.color, dialTex);
  }

  setFinish(id: FinishId) {
    const f = FINISHES[id];
    for (const m of [this.finish, this.lidInner, this.back]) {
      m.color.set(f.color);
      m.metalness = f.metalness;
      m.roughness = f.roughness;
    }
    this.ring.color.set(f.chain);
    this.bezel.color.set(f.color);
    this.bezel.metalness = f.metalness;
    this.bezel.roughness = Math.max(0.05, f.roughness - 0.1);
  }

  /** 0 = normal glossy dome, 1 = flat emissive #D4121A (used for the S4 handoff). */
  setDotFlat(k: number) {
    const m = this.dot;
    m.color.set(RED).multiplyScalar(1 - k);
    m.emissiveIntensity = k;
    // Never exactly 0: three.js would compile a second shader for the dot mid-scroll (at S4's red).
    m.clearcoat = Math.max(1e-3, 1 - k);
    m.specularIntensity = 1 - k;
    m.envMapIntensity = 1 - k;
    m.roughness = 0.08 + 0.9 * k;
  }

  /** Fade the crystal's reflections out before the camera goes macro. */
  setCrystalPresence(k: number) {
    // At full presence the softbox reflection stays a hint, not a hard band across the dial.
    this.crystal.specularIntensity = 0.55 * k;
    this.crystal.envMapIntensity = 0.75 * k; // its own studio (stage.ts); scene.environmentIntensity does not apply
    this.crystalLow.opacity = 0.12 * k;
  }

  dispose() {
    this.textures.forEach((t) => t.dispose());
    [this.finish, this.bezel, this.lidInner, this.back, this.dial, this.dot, this.crystal, this.crystalLow, this.chain, this.ring].forEach((m) => m.dispose());
  }
}
