// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MOODS } from "../lib/mood";
import type { SceneName } from "./names";
import type { Ctx, Stage } from "./paint";
import { SCENES } from "./scenes";

/** Stands in for the browser's canvas: writes down every call and refuses broken numbers. */
function recorder() {
  const calls: string[] = [];
  const gradient = { addColorStop: (at: number) => check("addColorStop", [at]) };
  const check = (name: string, args: unknown[]) => {
    for (const arg of args) {
      if (typeof arg === "number" && !Number.isFinite(arg)) throw new Error(`${name} got ${arg}`);
    }
    if ((name === "arc" && (args[2] as number) < 0) || (name === "addColorStop" && ((args[0] as number) < 0 || (args[0] as number) > 1))) {
      throw new Error(`${name} out of range: ${args.join(" ")}`);
    }
    calls.push(`${name} ${args.filter((arg) => typeof arg === "number").join(" ")}`);
    return gradient;
  };
  const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
    get: (target, name: string) => target[name] ?? ((...args: unknown[]) => check(name, args)),
    set: (target, name: string, value) => {
      if (typeof value === "number" && !Number.isFinite(value)) throw new Error(`${name} = ${value}`);
      target[name] = value;
      return true;
    },
  });
  return { ctx: ctx as unknown as Ctx, calls };
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => recorder().ctx) as never);
});
afterEach(() => vi.restoreAllMocks());

const PHONE: Stage = { w: 375, h: 812, u: 8.12, ratio: 1.5, dark: false };
const DESKTOP: Stage = { w: 1440, h: 900, u: 9, ratio: 1, dark: true };
const names = Object.keys(SCENES) as SceneName[];

function drawAt(name: SceneName, stage: Stage, seconds: number): string[] {
  const { ctx, calls } = recorder();
  const { back, frame, front, top } = SCENES[name](stage);
  back(ctx);
  frame?.(ctx, seconds);
  front?.(ctx);
  top?.(ctx, seconds);
  return calls;
}

test("there is a scene for every mood", () => {
  expect(names).toEqual(expect.arrayContaining([...MOODS]));
});

describe.each(names)("the %s scene", (name) => {
  test("draws without broken numbers, from the first moment to an hour later", () => {
    for (const stage of [PHONE, DESKTOP])
      for (const seconds of [0, 5.5, 40, 3600]) expect(drawAt(name, stage, seconds).length).toBeGreaterThan(10);
  });

  test("moves as time passes and looks the same on every visit", () => {
    expect(drawAt(name, DESKTOP, 5)).not.toEqual(drawAt(name, DESKTOP, 9));
    expect(drawAt(name, DESKTOP, 5)).toEqual(drawAt(name, DESKTOP, 5));
  });
});
