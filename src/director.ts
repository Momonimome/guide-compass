import { basePose, type Pose } from './gl/pose';
import { find } from './lib/dom';
import { lerp } from './lib/math';
import type { Place } from './resume';
import type { HeroScene } from './scenes/s1-hero';
import type { Scene, SceneContext } from './scenes/types';
import type { Pager } from './ui/pager';
import { setTheme } from './ui/theme';

/**
 * Runs the show, one call per animation frame. It finds the scene on screen, takes its 3D pose
 * and colours, draws the canvas, and then lets every scene update its page elements, so that
 * anything following the Compass reads the frame that has just been drawn.
 */
export class Director {
  private active: Scene;
  private readonly pose: Pose = basePose();
  private readonly hint = find('.bottomrow__hint');

  constructor(
    private readonly ctx: SceneContext,
    private readonly hero: HeroScene,
    private readonly scenes: readonly Scene[],
    private readonly pager: Pager,
    private readonly movePills: () => void,
  ) {
    this.active = hero;
  }

  /**
   * Where the visitor is. A scene counts once it is under way: S7 at rest is also the very
   * first pixel of S8.
   */
  get place(): Place {
    const scene = this.scenes.findLast(({ trigger }) => trigger.progress > 0.05) ?? this.hero;
    return { id: scene.id, progress: scene.trigger.progress };
  }

  /** Takes the visitor to a place, and `beyond` px further down. */
  returnTo({ id, progress }: Place, beyond = 0) {
    const { start, end } = (this.scenes.find((scene) => scene.id === id) ?? this.hero).trigger;
    this.ctx.jumpTo(lerp(start, end, progress) + beyond);
  }

  readonly frame = () => {
    const { ctx, scenes } = this;
    const { stage } = ctx;
    ctx.scroll = window.scrollY;

    // Scenes run in order, so the one on screen is the last that has started.
    this.active = scenes.findLast((scene) => scene.progress() > 0) ?? this.hero;
    const progress = this.active.progress();

    this.poseStage(progress);
    stage.setEnabled(this.active.showsStage?.(progress) ?? false);
    setTheme(this.active.theme(progress));
    stage.frame(performance.now());

    for (const scene of scenes) scene.update?.(scene.progress());

    const middle = ctx.scroll + ctx.vh / 2;
    const current = scenes.findLastIndex((scene) => scene.landing() <= middle);
    this.pager.show(Math.max(0, current));
    // "Scroll to open" has done its work once the lid is up.
    this.hint.classList.toggle('is-done', current > 1);
    this.movePills();
    ctx.cursor.frame();
  };

  private poseStage(progress: number) {
    const { active, hero, pose } = this;
    if (!active.pose) return;
    active.pose(progress, pose);
    // A visitor who scrolls on during the drop-in keeps what is left of it. S1 adds its own.
    if (active !== hero) {
      const { drop, swing, twist } = hero.dropIn();
      pose.drop += drop;
      pose.swing += swing;
      pose.yaw += twist;
    }
    Object.assign(this.ctx.stage.pose, pose);
  }
}
