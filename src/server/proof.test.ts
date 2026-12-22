import { describe, expect, test } from "vitest";
import { solve } from "../lib/proof-work";
import { createProofGate } from "./proof";

const FIVE_MINUTES = 5 * 60_000;

function gate() {
  const clock = { time: 1_000 };
  return { clock, ...createProofGate({ now: () => clock.time }) };
}

describe("createProofGate", () => {
  test("accepts a solved challenge once, so one solution cannot pay for many searches", async () => {
    const { challenge, accept } = gate();
    const proof = await solve(challenge());
    expect(await accept(proof)).toBe(true);
    expect(await accept(proof)).toBe(false);
  });

  test("accepts only one of two identical requests sent together", async () => {
    const { challenge, accept } = gate();
    const proof = await solve(challenge());
    const results = await Promise.all([accept(proof), accept(proof)]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  test("refuses a wrong solution and does not let it be guessed again", async () => {
    const { challenge, accept } = gate();
    let proof = await solve(challenge());
    while (proof.counter === 0) proof = await solve(challenge());
    // Solving stops at the first solution, so every counter before it is wrong.
    expect(await accept({ ...proof, counter: 0 })).toBe(false);
    expect(await accept(proof)).toBe(false);
  });

  test("refuses a challenge it did not sign, or one that was changed", async () => {
    const { challenge, accept } = gate();
    const own = await solve(challenge());
    const foreign = await solve(gate().challenge());
    expect(await accept(foreign)).toBe(false);
    expect(await accept({ ...own, expires: own.expires + FIVE_MINUTES })).toBe(false);
    expect(await accept(await solve({ ...own, salt: "0".repeat(32) }))).toBe(false);
    expect(await accept({ ...own, signature: "00" })).toBe(false);
  });

  test("checks only a few proofs at once, so a flood cannot take the whole processor", async () => {
    const { challenge, accept } = gate();
    const proofs = await Promise.all(Array.from({ length: 12 }, () => solve(challenge())));
    const results = await Promise.all(proofs.map(accept));
    expect(results.filter(Boolean)).toHaveLength(8);
    expect(await accept(await solve(challenge()))).toBe(true);
  });

  test("refuses an expired challenge", async () => {
    const { challenge, accept, clock } = gate();
    const proof = await solve(challenge());
    clock.time += FIVE_MINUTES;
    expect(await accept(proof)).toBe(false);
  });

  test("remembers a used challenge until it expires", async () => {
    const { challenge, accept, clock } = gate();
    clock.time += FIVE_MINUTES - 1;
    const proof = await solve(challenge());
    expect(await accept(proof)).toBe(true);
    clock.time += FIVE_MINUTES - 1;
    expect(await accept(proof)).toBe(false);
  });
});
