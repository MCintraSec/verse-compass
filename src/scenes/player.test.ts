// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Scene } from "./paint";
import { ScenePlayer } from "./player";

let frames: FrameRequestCallback[];
let reducedMotion: boolean;
let player: ScenePlayer | undefined;
let canvas: HTMLCanvasElement;

beforeEach(() => {
  frames = [];
  reducedMotion = false;
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.spyOn(performance, "now").mockReturnValue(0);
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal("cancelAnimationFrame", () => (frames = []));
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const contexts = new WeakMap<HTMLCanvasElement, object>();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    const known = contexts.get(this) ?? { canvas: this, globalAlpha: 1, setTransform: vi.fn(), drawImage: vi.fn(), scale: vi.fn() };
    contexts.set(this, known);
    return known;
  } as never);
});

afterEach(() => {
  player?.stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A scene that only writes down the moments it was drawn at. */
function fakeScene() {
  const moments: number[] = [];
  const build = vi.fn<Scene>(() => ({ back: vi.fn(), front: vi.fn(), frame: (_ctx, seconds) => moments.push(seconds) }));
  return { build, moments };
}

function start() {
  canvas = document.createElement("canvas");
  player = ScenePlayer.on(canvas)!;
  return player;
}

/** The browser asking for the next picture at a given millisecond. */
function frameAt(milliseconds: number) {
  const [next] = frames.splice(0);
  next!(milliseconds);
}

test("plays a scene from its beginning, at about 30 pictures a second", () => {
  const { build, moments } = fakeScene();
  start().show(build, false);
  frameAt(100);
  frameAt(110);
  frameAt(140);
  expect(moments).toEqual([0.1, 0.14]);
});

test("draws both scenes while one dissolves into the other, then only the new one", () => {
  const [first, second] = [fakeScene(), fakeScene()];
  start().show(first.build, false);
  player!.show(second.build, false);
  const shown = canvas.getContext("2d")! as unknown as { globalAlpha: number; drawImage: ReturnType<typeof vi.fn> };
  const alphas: number[] = [];
  shown.drawImage.mockImplementation(() => alphas.push(shown.globalAlpha));
  frameAt(450);
  frameAt(2000);
  expect(first.moments).toEqual([0.45]);
  expect(second.moments).toEqual([0.45, 2]);
  // Back and front of the old scene, the new one half visible over them, then the new one alone.
  expect(alphas).toEqual([1, 1, 0.5, 1, 1]);
});

test("does not start over when the same scene is asked for again", () => {
  const { build } = fakeScene();
  start().show(build, false);
  player!.show(build, false);
  expect(build).toHaveBeenCalledTimes(1);
  player!.show(build, true);
  expect(build).toHaveBeenCalledTimes(2);
});

test("shows one still picture to people who asked their device for less motion", () => {
  reducedMotion = true;
  const { build, moments } = fakeScene();
  start().show(build, false);
  expect(moments).toEqual([40]);
  expect(frames).toHaveLength(0);
});

test("the button holds the picture where it is and goes on from there", () => {
  const { build, moments } = fakeScene();
  start().show(build, false);
  vi.mocked(performance.now).mockReturnValue(3000);
  player!.pause(true);
  expect(frames).toHaveLength(0);
  expect(moments).toEqual([3]);

  vi.mocked(performance.now).mockReturnValue(60_000);
  player!.pause(false);
  frameAt(60_500);
  expect(moments).toEqual([3, 3.5]);
});

test("a scene that arrives while stopped shows its settled moment", () => {
  const { build, moments } = fakeScene();
  start().pause(true);
  player!.show(build, false);
  expect(moments).toEqual([40]);
  expect(frames).toHaveLength(0);
});

test("does nothing once the page let go of it", () => {
  const { build } = fakeScene();
  start().stop();
  player!.show(build, false);
  expect(build).not.toHaveBeenCalled();
});

test("rests while the tab is hidden", () => {
  const { build } = fakeScene();
  start().show(build, false);
  vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(frames).toHaveLength(0);
});

test("ignores a phone's address bar, which does not change the canvas", () => {
  const { build } = fakeScene();
  start().show(build, false);
  dispatchEvent(new Event("resize"));
  vi.advanceTimersByTime(200);
  expect(build).toHaveBeenCalledTimes(1);
});

test("redraws once after the window stops changing size", () => {
  const { build } = fakeScene();
  start().show(build, false);
  Object.defineProperties(canvas, { clientWidth: { value: 800 }, clientHeight: { value: 600 } });
  dispatchEvent(new Event("resize"));
  dispatchEvent(new Event("resize"));
  vi.advanceTimersByTime(200);
  expect(build).toHaveBeenCalledTimes(2);
});

test("gives up quietly where the browser cannot draw", () => {
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
  expect(ScenePlayer.on(document.createElement("canvas"))).toBeUndefined();
});
