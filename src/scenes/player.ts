import type { Ctx, Layers, Scene, Stage } from "./paint";

/** Slow scenes do not need more, and it halves the work on a phone. */
const FRAMES_PER_SECOND = 30;
/** globals.css brings the words in from the middle of it, once the new sky is behind them. */
const FADE_MS = 900;
/** The moment shown to people who asked for less motion, with every lamp and window already lit. */
const STILL_AT_SECONDS = 40;
const RESIZE_WAIT_MS = 150;
const MAX_RATIO = 1.5;
/** The scenes are soft, so on a big screen fewer pixels look the same and run far lighter. */
const MAX_PIXELS = 1_300_000;

interface Playing {
  scene: Scene;
  layers: Layers;
  back: HTMLCanvasElement;
  front?: HTMLCanvasElement;
  startedAt: number;
}

/** Draws one scene on a canvas and dissolves into the next one when asked. */
export class ScenePlayer {
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)");
  private stage: Stage = { w: 0, h: 0, u: 0, ratio: 1, dark: false };
  private current?: Playing;
  private leaving?: Playing;
  /** When the visitor stopped the movement. */
  private pausedAt?: number;
  private stopped = false;
  private frameId = 0;
  private lastDraw = 0;
  private resizeTimer?: ReturnType<typeof setTimeout>;

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly ctx: Ctx,
    private readonly overCtx: Ctx,
  ) {
    addEventListener("resize", this.resizeSoon);
    document.addEventListener("visibilitychange", this.run);
    this.still.addEventListener("change", this.run);
  }

  /** Undefined where the browser cannot draw: the page then keeps its plain sky. */
  static on(canvas: HTMLCanvasElement): ScenePlayer | undefined {
    const ctx = canvas.getContext("2d");
    const over = document.createElement("canvas").getContext("2d");
    return ctx && over ? new ScenePlayer(canvas, ctx, over) : undefined;
  }

  show(scene: Scene, dark: boolean) {
    if (this.stopped || (this.current?.scene === scene && this.stage.dark === dark)) return;
    this.leaving = this.current;
    this.measure(dark);
    // A scene that arrives while everything is stopped shows its settled moment, not its empty start.
    const startedAt = this.pausedAt === undefined ? performance.now() : this.pausedAt - STILL_AT_SECONDS * 1000;
    this.current = this.prepare(scene, startedAt);
    this.run();
  }

  /** Holds the picture as it is, and goes on from there. */
  pause(paused: boolean) {
    if (this.stopped || paused === (this.pausedAt !== undefined)) return;
    const now = performance.now();
    if (this.current && this.pausedAt !== undefined) {
      this.current = { ...this.current, startedAt: this.current.startedAt + now - this.pausedAt };
    }
    this.pausedAt = paused ? now : undefined;
    this.run();
  }

  stop() {
    this.stopped = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.resizeTimer);
    removeEventListener("resize", this.resizeSoon);
    document.removeEventListener("visibilitychange", this.run);
    this.still.removeEventListener("change", this.run);
  }

  /** Says whether the size changed. */
  private measure(dark: boolean): boolean {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const ratio = Math.min(devicePixelRatio || 1, MAX_RATIO, Math.sqrt(MAX_PIXELS / Math.max(1, w * h)));
    this.stage = { w, h, u: h / 100, ratio, dark };
    const [width, height] = [Math.round(w * ratio), Math.round(h * ratio)];
    if (this.canvas.width === width && this.canvas.height === height) return false;
    for (const canvas of [this.canvas, this.overCtx.canvas]) {
      canvas.width = width;
      canvas.height = height;
    }
    // Its pictures have the old size.
    this.leaving = undefined;
    return true;
  }

  private prepare(scene: Scene, startedAt: number): Playing {
    const layers = scene(this.stage);
    const paint = (draw: (ctx: Ctx) => void) => {
      const canvas = document.createElement("canvas");
      canvas.width = this.canvas.width;
      canvas.height = this.canvas.height;
      const ctx = canvas.getContext("2d")!;
      ctx.scale(this.stage.ratio, this.stage.ratio);
      draw(ctx);
      return canvas;
    };
    return { scene, layers, startedAt, back: paint(layers.back), front: layers.front && paint(layers.front) };
  }

  /**
   * Dragging a window edge fires this many times, and each one would redraw the whole scene. The
   * address bar of a phone fires it too, without changing the size of the canvas.
   */
  private resizeSoon = () => {
    clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => {
      if (!this.current || !this.measure(this.stage.dark)) return;
      this.current = this.prepare(this.current.scene, this.current.startedAt);
      this.run();
    }, RESIZE_WAIT_MS);
  };

  private run = () => {
    cancelAnimationFrame(this.frameId);
    if (document.hidden || !this.current) return;
    if (this.still.matches || this.pausedAt !== undefined) {
      this.leaving = undefined;
      const { startedAt } = this.current;
      this.draw(this.ctx, this.current, this.still.matches ? STILL_AT_SECONDS : (this.pausedAt! - startedAt) / 1000);
      return;
    }
    this.lastDraw = 0;
    this.frameId = requestAnimationFrame(this.tick);
  };

  private tick = (now: number) => {
    this.frameId = requestAnimationFrame(this.tick);
    if (!this.current || now - this.lastDraw < 1000 / FRAMES_PER_SECOND - 4) return;
    this.lastDraw = now;
    const shownFor = Math.max(0, now - this.current.startedAt);
    if (!this.leaving || shownFor >= FADE_MS) {
      this.leaving = undefined;
      this.draw(this.ctx, this.current, shownFor / 1000);
      return;
    }
    // The new scene is drawn apart and laid over the old one, so both dissolve as whole pictures.
    this.draw(this.ctx, this.leaving, (now - this.leaving.startedAt) / 1000);
    this.draw(this.overCtx, this.current, shownFor / 1000);
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.globalAlpha = shownFor / FADE_MS;
    this.ctx.drawImage(this.overCtx.canvas, 0, 0);
    this.ctx.globalAlpha = 1;
  };

  private draw(ctx: Ctx, { back, front, layers }: Playing, seconds: number) {
    const { ratio } = this.stage;
    const picture = (canvas: HTMLCanvasElement) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(canvas, 0, 0);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    picture(back);
    layers.frame?.(ctx, seconds);
    if (front) picture(front);
    layers.top?.(ctx, seconds);
  }
}
