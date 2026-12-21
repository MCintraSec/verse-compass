import { afterEach, describe, expect, test, vi } from "vitest";
import { positiveInteger } from "./env";

afterEach(() => vi.unstubAllEnvs());

describe("positiveInteger", () => {
  test("uses the default when the variable is missing or empty", () => {
    vi.stubEnv("SEARCHES_PER_DAY", "");
    expect(positiveInteger("SEARCHES_PER_DAY", 300)).toBe(300);
    expect(positiveInteger("NOT_SET_ANYWHERE", 6)).toBe(6);
  });

  test("reads a whole number above zero", () => {
    vi.stubEnv("SEARCHES_PER_DAY", "1000");
    expect(positiveInteger("SEARCHES_PER_DAY", 300)).toBe(1000);
  });

  test.each(["0", "-5", "2.5", "ten", "1e999"])("refuses %s instead of turning the limit off", (value) => {
    vi.stubEnv("SEARCHES_PER_DAY", value);
    expect(() => positiveInteger("SEARCHES_PER_DAY", 300)).toThrow("SEARCHES_PER_DAY must be a whole number above 0");
  });
});
