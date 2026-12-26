export type Tier = 'high' | 'low';

/** Frames averaged before deciding, and the average (ms) above which the tier drops. */
const SAMPLE_FRAMES = 40;
const SLOW_FRAME_MS = 22;
/** The most one frame can count for, so that a single hitch does not decide. */
const LONGEST_FRAME_MS = 100;

/** Graphics chips known to miss 60 fps on this scene, plus every software renderer. */
const WEAK_GPU =
  /SwiftShader|llvmpipe|Basic Render|PowerVR (SGX|Rogue G[EX])|Mali-(4\d\d|T\d+|G31|G5[0-2])|Adreno \(TM\) [2-5]\d\d/i;

/**
 * Picks how much detail to draw. Weak devices start on the low tier, so they never pay for
 * the high one; the rest start high and drop once if their first frames run slow. The low
 * tier draws at one pixel per CSS pixel, with a simpler chain and dial and no film grain.
 */
export class Quality {
  tier: Tier = 'high';
  onLow: (() => void) | null = null;

  private readonly touch = matchMedia('(hover: none), (pointer: coarse)').matches;
  private samples: number[] = [];
  private last = 0;
  private decided = false;

  /** `gpu` is the graphics chip's name, where the browser gives it. */
  constructor(gpu: string) {
    const asked = new URLSearchParams(location.search).get('q');
    if (asked === 'low' || (asked === null && isWeak(gpu))) this.set('low');
    if (asked !== null) this.decided = true;
  }

  get pixelRatio() {
    if (this.tier === 'low') return 1;
    return Math.min(window.devicePixelRatio || 1, this.touch ? 1.5 : 2);
  }

  /** Call at the start of every frame that will be drawn, with its timestamp. */
  sample(now: number) {
    if (this.decided) return;
    if (this.last) this.samples.push(Math.min(now - this.last, LONGEST_FRAME_MS));
    this.last = now;
    if (this.samples.length < SAMPLE_FRAMES) return;
    this.decided = true;
    const mean = this.samples.reduce((sum, ms) => sum + ms, 0) / this.samples.length;
    if (mean > SLOW_FRAME_MS) {
      this.set('low');
      this.onLow?.();
    }
  }

  /** Call when a frame is skipped, so the gap is not counted as a slow frame. */
  gap() {
    this.last = 0;
  }

  private set(tier: 'low') {
    this.tier = tier;
    this.decided = true;
    document.documentElement.classList.add('q-low');
  }
}

/** Exported for tests. */
export function isWeak(gpu: string, memoryGb = navigatorMemory()) {
  return WEAK_GPU.test(gpu) || memoryGb <= 2;
}

/** Chrome reports rounded device memory; other browsers do not, and count as capable. */
function navigatorMemory(): number {
  return (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
}
