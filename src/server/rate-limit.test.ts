import { beforeEach, describe, expect, test } from "vitest";
import { createRateLimiter, type RateLimiter } from "./rate-limit";

const MINUTE = 60_000;
let time: number;
let limiter: RateLimiter;

beforeEach(() => {
  time = 0;
  limiter = createRateLimiter({
    perClient: 2,
    windowMs: MINUTE,
    perClientPerDay: 3,
    perDay: 5,
    now: () => time,
  });
});

const checkTimes = (client: string, times: number) =>
  Array.from({ length: times }, () => limiter.check(client));

describe("createRateLimiter", () => {
  test("blocks a client over its limit and says how long to wait", () => {
    time = 15_000;
    expect(checkTimes("a", 3)).toEqual([0, 0, 45]);
  });

  test("counts each client separately", () => {
    checkTimes("a", 3);
    expect(limiter.check("b")).toBe(0);
  });

  test("lets the client back in after the window", () => {
    checkTimes("a", 3);
    time = MINUTE;
    expect(limiter.check("a")).toBe(0);
  });

  test("caps the whole day, whoever asks, and opens again the next day", () => {
    for (const client of ["a", "b"]) checkTimes(client, 2);
    expect(limiter.check("c")).toBe(0);
    expect(limiter.check("d")).toBe(24 * 60 * 60);
    time = 24 * 60 * MINUTE;
    expect(limiter.check("d")).toBe(0);
  });

  test("stops one visitor from using up everyone's day", () => {
    checkTimes("a", 2);
    time = MINUTE;
    expect(checkTimes("a", 2)).toEqual([0, 24 * 60 * 60 - 60]);
    expect(limiter.check("b")).toBe(0);
  });

  test("does not count blocked requests against the day", () => {
    checkTimes("a", 10);
    expect(checkTimes("b", 2)).toEqual([0, 0]);
  });
});
