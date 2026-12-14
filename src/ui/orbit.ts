/**
 * Orbit text: words set on a circle around a point of the 3D object, like the lettering
 * on a seal. The top arc reads left to right over the circle with its letters standing
 * outward; the bottom arc reads left to right under it, upright. The circle follows the
 * object every frame (centre, radius, tilt), so the words move as part of it instead of
 * scrolling across it.
 *
 * One fixed SVG layer holds every orbit (aria-hidden: the same words stay in the page as
 * visually hidden text). Characters are tspans so they can appear one after another.
 */

const NS = 'http://www.w3.org/2000/svg';
let layer: SVGSVGElement | null = null;
let uid = 0;

function getLayer() {
  if (!layer) {
    layer = document.createElementNS(NS, 'svg');
    layer.setAttribute('class', 'orbit-layer');
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }
  return layer;
}

/** A run of words; italic runs use the serif's italic. */
export type Run = { text: string; italic?: boolean };

interface Arc {
  path: SVGPathElement;
  text: SVGTextElement;
  chars: SVGTSpanElement[];
  /** Advance width per px of font size. */
  em: number;
}

export interface OrbitOpts {
  top?: Run[];
  bottom?: Run[];
  /** Font size range in px; the largest that fits the arcs is used. */
  size: [number, number];
  /** Space between the circle and the letters, px. */
  gap: number;
  /** Share of each half circle the words may take (0..1). */
  span?: number;
}

export class Orbit {
  private g: SVGGElement;
  private arcs: { top?: Arc; bottom?: Arc } = {};
  // -1 (never a real k or o) forces the first write; NaN would make every comparison false.
  private last = { x: NaN, y: NaN, r: NaN, rot: NaN, k: -1, o: -1, fs: NaN };

  constructor(private opts: OrbitOpts) {
    const root = getLayer();
    this.g = document.createElementNS(NS, 'g');
    this.g.setAttribute('class', 'orbit');
    this.g.style.visibility = 'hidden';
    root.appendChild(this.g);
    if (opts.top) this.arcs.top = this.build(opts.top);
    if (opts.bottom) this.arcs.bottom = this.build(opts.bottom);
  }

  private build(runs: Run[]): Arc {
    const id = `orbit-${++uid}`;
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('id', id);
    path.setAttribute('fill', 'none');
    const text = document.createElementNS(NS, 'text');
    text.setAttribute('class', 'orbit__t');
    const tp = document.createElementNS(NS, 'textPath');
    tp.setAttribute('href', `#${id}`);
    tp.setAttribute('startOffset', '50%');
    tp.setAttribute('text-anchor', 'middle');
    const chars: SVGTSpanElement[] = [];
    for (const run of runs) {
      for (const c of run.text) {
        const t = document.createElementNS(NS, 'tspan');
        t.textContent = c === ' ' ? ' ' : c;
        if (run.italic) t.setAttribute('font-style', 'italic');
        tp.appendChild(t);
        chars.push(t);
      }
    }
    text.appendChild(tp);
    this.g.append(path, text);

    // Measure once, off the path, at 100px.
    const probe = document.createElementNS(NS, 'text');
    probe.setAttribute('class', 'orbit__t');
    probe.setAttribute('font-size', '100');
    chars.forEach((c) => probe.appendChild(c.cloneNode(true)));
    getLayer().appendChild(probe);
    const em = probe.getComputedTextLength() / 100;
    probe.remove();
    return { path, text, chars, em };
  }

  /**
   * Place the orbit. (x, y) centre and r radius in CSS px; rot in degrees (clockwise);
   * k reveals the characters in reading order (0..1); o is the overall opacity.
   */
  set(x: number, y: number, r: number, rot: number, k: number, o: number) {
    const L = this.last;
    const visible = o > 0.001 && k > 0.001 && r > 0;
    this.g.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) { L.o = -1; return; }

    const span = this.opts.span ?? 0.86;
    const { top, bottom } = this.arcs;
    // Largest size in range at which each arc fits its share of its half circle.
    let fs = this.opts.size[1];
    const half = Math.PI * (r + this.opts.gap);
    if (top) fs = Math.min(fs, (span * half) / top.em);
    if (bottom) fs = Math.min(fs, (span * half) / bottom.em);
    fs = Math.max(this.opts.size[0], Math.round(fs * 2) / 2);

    const moved = Math.abs(x - L.x) > 0.2 || Math.abs(y - L.y) > 0.2 || Math.abs(r - L.r) > 0.2 || fs !== L.fs;
    if (moved) {
      L.x = x; L.y = y; L.r = r; L.fs = fs;
      if (top) {
        // Baseline just outside the circle; clockwise from the bottom, so 50% is the top.
        const R = r + this.opts.gap + 0.18 * fs;
        top.path.setAttribute('d', `M${x} ${y + R}A${R} ${R} 0 0 1 ${x} ${y - R}A${R} ${R} 0 0 1 ${x} ${y + R}`);
        top.text.setAttribute('font-size', String(fs));
      }
      if (bottom) {
        // Letters hang inward: the baseline sits a cap height further out. Anticlockwise
        // from the top, so 50% is the bottom and the words read left to right, upright.
        const R = r + this.opts.gap + 0.72 * fs;
        bottom.path.setAttribute('d', `M${x} ${y - R}A${R} ${R} 0 0 0 ${x} ${y + R}A${R} ${R} 0 0 0 ${x} ${y - R}`);
        bottom.text.setAttribute('font-size', String(fs));
      }
    }
    if (moved || Math.abs(rot - L.rot) > 0.05) {
      L.rot = rot;
      this.g.setAttribute('transform', `rotate(${rot.toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})`);
    }
    if (Math.abs(o - L.o) > 0.004) {
      L.o = o;
      this.g.style.opacity = o.toFixed(3);
    }
    if (Math.abs(k - L.k) > 0.002) {
      L.k = k;
      // Characters appear in reading order (top arc, then bottom), each over a short window.
      const all = [...(top?.chars ?? []), ...(bottom?.chars ?? [])];
      const n = all.length, w = 8;
      all.forEach((c, i) => {
        const a = Math.min(1, Math.max(0, (k * (n + w) - i) / w));
        // fill-opacity, not opacity: Chrome and Safari ignore opacity on tspan.
        c.style.fillOpacity = a.toFixed(2);
      });
    }
  }

  hide() {
    this.g.style.visibility = 'hidden';
    this.last.o = -1;
  }
}
