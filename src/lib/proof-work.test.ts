import { describe, expect, test } from "vitest";
import { isSolution, solve } from "./proof-work";

const challenge = { salt: "a".repeat(32), expires: 1, signature: "b".repeat(64) };

describe("solve", () => {
  test("finds the first counter that solves the challenge", async () => {
    const proof = await solve(challenge);
    expect(proof).toEqual({ ...challenge, counter: proof.counter });
    expect(await isSolution(challenge.salt, proof.counter)).toBe(true);
    for (let counter = 0; counter < proof.counter; counter++) {
      expect(await isSolution(challenge.salt, counter)).toBe(false);
    }
  });

  test("stops when the search is cancelled", async () => {
    await expect(solve(challenge, AbortSignal.abort())).rejects.toThrow();
  });
});
