import * as THREE from 'three';

/** Textures drawn in code on 2D canvases: no image files to load for the model. */

/** How dark a contact shadow is where the two things touch: 0 is clear, 1 is black. */
const CONTACT_DENSITY = 0.5;

function drawTexture(
  size: number,
  colorSpace: THREE.ColorSpace,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  return texture;
}

/**
 * The dial: grey, lighter at the centre and darker at the edge, with hairline radial brushing
 * and the soft shadow the raised bezel throws from the top left. No marks of any kind.
 */
export function dialTexture(size: number) {
  return drawTexture(size, THREE.SRGBColorSpace, (ctx) => {
    const r = size / 2;
    const face = ctx.createRadialGradient(r, r, 0, r, r, r);
    face.addColorStop(0, '#8B8D90');
    face.addColorStop(0.4, '#76787B');
    face.addColorStop(1, '#4A4C4F');
    ctx.fillStyle = face;
    ctx.fillRect(0, 0, size, size);

    const strokes = 720;
    ctx.lineWidth = size / 2048;
    for (let i = 0; i < strokes; i++) {
      const a = (i / strokes) * Math.PI * 2;
      ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      ctx.beginPath();
      ctx.moveTo(r, r);
      ctx.lineTo(r + Math.cos(a) * r, r + Math.sin(a) * r);
      ctx.stroke();
    }

    // Lit from the top left, the bezel's shadow is deepest there and fades out opposite.
    const shift = size * 0.012;
    const shadow = ctx.createRadialGradient(
      r + shift,
      r + shift,
      r * 0.8,
      r + shift,
      r + shift,
      r * 1.01,
    );
    shadow.addColorStop(0, 'rgba(10,10,12,0)');
    shadow.addColorStop(0.55, 'rgba(10,10,12,0.12)');
    shadow.addColorStop(1, 'rgba(10,10,12,0.72)');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, size, size);
  });
}

/**
 * Direction of the dial's brushing, for the material's anisotropy: red and green hold the
 * direction the highlight stretches in (around the dial, because the brushing is radial) and
 * blue its strength. It turns a round highlight into the bow-tie sheen of a sunray dial.
 */
export function sunrayTexture(size: number) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - size / 2;
      const dy = y + 0.5 - size / 2;
      const r = Math.hypot(dx, dy);
      const i = (y * size + x) * 4;
      data[i] = 127.5 * (1 - dy / r);
      data[i + 1] = 127.5 * (1 + dx / r);
      data[i + 2] = 255 * Math.min(1, r / (size * 0.08)); // no direction at the very centre
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The soft shadow around the foot of something round, as an alpha map: light where it is dense,
 * black where it has faded out. `foot` is the thing's radius as a share of the shadow's. The
 * fade slows down toward the end, so the shadow has no visible rim.
 */
export function contactShadowTexture(size: number, foot: number) {
  return drawTexture(size, THREE.NoColorSpace, (ctx) => {
    const r = size / 2;
    const shadow = ctx.createRadialGradient(r, r, r * foot, r, r, r);
    const stops = 12;
    for (let i = 0; i <= stops; i++) {
      const density = Math.round(255 * CONTACT_DENSITY * (1 - i / stops) ** 3);
      shadow.addColorStop(i / stops, `rgb(${density},${density},${density})`);
    }
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, size, size);
  });
}

/** Something cut into a round metal face `faceMm` across. */
export interface Engraving {
  faceMm: number;
  draw(ctx: CanvasRenderingContext2D, size: number, pxPerMm: number): void;
}

/**
 * An engraving as two textures: `mask`, white where metal has been cut away, and `bump`, the
 * same shape inverted, so the walls of each letter catch the light.
 */
export function engravingTextures(size: number, engraving: Engraving) {
  const paint = (background: string, ink: string) =>
    drawTexture(size, THREE.NoColorSpace, (ctx) => {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = ink;
      engraving.draw(ctx, size, size / engraving.faceMm);
    });
  return { mask: paint('#000', '#fff'), bump: paint('#fff', '#000') };
}

/** Anton's cap height as a share of its font size. */
const ANTON_CAP_HEIGHT = 0.86;

/** Text set in Anton, centred on the face, with its capitals `capMm` tall. */
export function engravedText(text: string, faceMm: number, capMm: number, tracking = 0): Engraving {
  return {
    faceMm,
    draw(ctx, size, pxPerMm) {
      const fontSize = (capMm * pxPerMm) / ANTON_CAP_HEIGHT;
      const gap = fontSize * tracking;
      ctx.font = `400 ${fontSize}px Anton`;
      ctx.textBaseline = 'middle';
      const letters = [...text].map((char) => ({ char, width: ctx.measureText(char).width }));
      const total = letters.reduce((sum, l) => sum + l.width, 0) + gap * (letters.length - 1);
      let x = (size - total) / 2;
      for (const { char, width } of letters) {
        ctx.fillText(char, x, size / 2);
        x += width + gap;
      }
    },
  };
}

/** An image, centred on the face and `widthMm` wide, cut in the current ink colour. */
export function engravedImage(image: HTMLImageElement, faceMm: number, widthMm: number): Engraving {
  return {
    faceMm,
    draw(ctx, size, pxPerMm) {
      const w = widthMm * pxPerMm;
      const h = (w * image.naturalHeight) / image.naturalWidth;
      // Used as a stencil: only its shape counts, painted in whichever ink is asked for.
      const stencil = document.createElement('canvas');
      stencil.width = Math.ceil(w);
      stencil.height = Math.ceil(h);
      const s = stencil.getContext('2d');
      if (!s) return;
      s.drawImage(image, 0, 0, w, h);
      s.globalCompositeOperation = 'source-in';
      s.fillStyle = ctx.fillStyle;
      s.fillRect(0, 0, w, h);
      ctx.drawImage(stencil, (size - w) / 2, (size - h) / 2);
    },
  };
}

/** Decodes an SVG string for drawing on a canvas. Resolves to null when it cannot. */
export async function loadSvgImage(svg: string | null): Promise<HTMLImageElement | null> {
  if (!svg) return null;
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
