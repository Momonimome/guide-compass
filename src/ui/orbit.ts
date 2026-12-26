import { clamp01 } from '../lib/math';

/**
 * Orbit text: words set on a circle around part of the Compass, like the lettering on a seal.
 * The top arc reads left to right over the circle, the bottom arc left to right beneath it.
 * The circle follows the object every frame, so the words belong to it instead of sliding
 * across it.
 *
 * All orbits share one fixed SVG layer, hidden from assistive technology: the same words are
 * always in the page as ordinary text.
 */

const SVG = 'http://www.w3.org/2000/svg';

/** Where the baseline sits, in font sizes beyond the circle and its gap. */
const TOP_BASELINE = 0.18;
const BOTTOM_BASELINE = 0.72; // letters hang inward, so it is a cap height further out
/** In font sizes, as .orbit__t in ui.css has it. */
const LETTER_SPACING = 0.01;
/** How many characters are part-way through appearing at any moment. */
const FRONTIER = 8;

/** A run of words. Italic runs use the serif's own italic. */
export interface Run {
  text: string;
  italic?: boolean;
}

interface OrbitOptions {
  top?: Run[];
  bottom?: Run[];
  /** Smallest and largest font size, in px. The largest that fits is used. */
  size: [min: number, max: number];
  /** Space between the circle and the letters, in px. */
  gap: number;
  /** Share of a half circle the words may fill, 0..1. */
  span?: number;
}

interface Circle {
  x: number;
  y: number;
  r: number;
}

interface Appearance {
  /** Rotation in degrees, clockwise. */
  turn: number;
  /** Share of the characters written so far, in reading order. */
  written: number;
  opacity: number;
}

interface Arc {
  side: 'top' | 'bottom';
  path: SVGPathElement;
  text: SVGTextElement;
  characters: SVGTSpanElement[];
  /** Length of the text, in font sizes. */
  length: number;
}

let layer: SVGSVGElement | null = null;
let nextId = 0;

const create = <K extends keyof SVGElementTagNameMap>(name: K, attributes = {}) => {
  const el = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value));
  return el;
};

function sharedLayer() {
  if (!layer) {
    layer = create('svg', { class: 'orbit-layer', 'aria-hidden': true });
    document.body.append(layer);
  }
  return layer;
}

export class Orbit {
  private readonly group = create('g');
  private readonly arcs: Arc[] = [];
  private readonly characters: SVGTSpanElement[];
  private visible = true;
  /** What is currently drawn, so that only real changes touch the DOM. */
  private drawn = { x: 0, y: 0, r: 0, size: 0, turn: 0, written: -1, opacity: -1 };

  constructor(private readonly options: OrbitOptions) {
    sharedLayer().append(this.group);
    if (options.top) this.arcs.push(this.buildArc('top', options.top));
    if (options.bottom) this.arcs.push(this.buildArc('bottom', options.bottom));
    this.characters = this.arcs.flatMap((arc) => arc.characters);
    this.hide();
  }

  draw({ x, y, r }: Circle, { turn, written, opacity }: Appearance) {
    if (opacity <= 0.001 || written <= 0.001 || r <= 0) {
      this.hide();
      return;
    }
    if (!this.visible) {
      this.visible = true;
      this.group.style.visibility = 'visible';
    }

    const { drawn } = this;
    const size = this.fitSize(r);
    const moved =
      Math.abs(x - drawn.x) > 0.2 ||
      Math.abs(y - drawn.y) > 0.2 ||
      Math.abs(r - drawn.r) > 0.2 ||
      size !== drawn.size;
    if (moved) {
      Object.assign(drawn, { x, y, r, size });
      for (const arc of this.arcs) this.placeArc(arc);
    }
    if (moved || Math.abs(turn - drawn.turn) > 0.05) {
      drawn.turn = turn;
      const centre = `${x.toFixed(1)} ${y.toFixed(1)}`;
      this.group.setAttribute('transform', `rotate(${turn.toFixed(2)} ${centre})`);
    }
    if (Math.abs(opacity - drawn.opacity) > 0.004) {
      drawn.opacity = opacity;
      this.group.style.opacity = opacity.toFixed(3);
    }
    if (Math.abs(written - drawn.written) > 0.002) {
      drawn.written = written;
      this.write(written);
    }
  }

  hide() {
    if (!this.visible) return;
    this.visible = false;
    this.group.style.visibility = 'hidden';
  }

  /** The largest size in range at which every arc fits its share of its half circle. */
  private fitSize(r: number) {
    const { size, gap, span = 0.86 } = this.options;
    const room = span * Math.PI * (r + gap);
    const fitting = Math.min(size[1], ...this.arcs.map((arc) => room / arc.length));
    return Math.max(size[0], Math.round(fitting * 2) / 2);
  }

  private placeArc({ side, path, text }: Arc) {
    const { x, y, r, size } = this.drawn;
    const top = side === 'top';
    const radius = r + this.options.gap + (top ? TOP_BASELINE : BOTTOM_BASELINE) * size;
    // A full circle in two halves. It starts opposite the text, so the text's middle is always
    // at 50% of the path; its direction decides which way the letters stand.
    const from = top ? y + radius : y - radius;
    const to = top ? y - radius : y + radius;
    const half = `A${radius} ${radius} 0 0 ${top ? 1 : 0} ${x}`;
    path.setAttribute('d', `M${x} ${from}${half} ${to}${half} ${from}`);
    text.setAttribute('font-size', String(size));
  }

  private write(written: number) {
    const reach = written * (this.characters.length + FRONTIER);
    this.characters.forEach((character, i) => {
      // Chrome and Safari ignore `opacity` on a tspan, but not `fill-opacity`.
      character.style.fillOpacity = clamp01((reach - i) / FRONTIER).toFixed(2);
    });
  }

  private buildArc(side: Arc['side'], runs: Run[]): Arc {
    const id = `orbit-${nextId++}`;
    const path = create('path', { id, fill: 'none' });
    const text = create('text', { class: 'orbit__t' });
    const onPath = create('textPath', {
      href: `#${id}`,
      startOffset: '50%',
      'text-anchor': 'middle',
    });
    const characters = runs.flatMap((run) =>
      [...run.text].map((character) => {
        const el = create('tspan', run.italic ? { 'font-style': 'italic' } : {});
        el.textContent = character === ' ' ? '\u00a0' : character; // plain spaces collapse
        return el;
      }),
    );
    onPath.append(...characters);
    text.append(onPath);
    this.group.append(path, text);
    return { side, path, text, characters, length: measure(runs) };
  }
}

/**
 * Length of the text in font sizes. Measured on a canvas, because asking the page itself would
 * make the browser lay all of it out again, in the middle of start-up.
 */
function measure(runs: Run[]) {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return 1;
  const width = ({ text, italic }: Run) => {
    ctx.font = `${italic ? 'italic ' : ''}100px "Instrument Serif"`;
    return ctx.measureText(text).width / 100 + LETTER_SPACING * text.length;
  };
  return runs.reduce((sum, run) => sum + width(run), 0);
}
