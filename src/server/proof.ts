import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { type Challenge, isSolution, type Proof } from "../lib/proof-work";

export interface ProofGate {
  challenge(): Challenge;
  /** True once per solved challenge. */
  accept(proof: Proof): Promise<boolean>;
}

const LIFETIME_MS = 5 * 60_000;
/** Checking a proof takes about 10 ms of processor time, which a flood of wrong ones could use up. */
const MAX_CHECKS_AT_ONCE = 8;

/**
 * Makes each search cost the visitor's browser a little work, so scripts that only send
 * requests get nowhere and the others pay in computer time. It does not stop a determined
 * bot: the limits in rate-limit.ts are what caps the spending.
 *
 * Challenges are signed instead of stored. The key lives in memory, so a restart cancels the
 * open ones, and the page then asks for another.
 */
export function createProofGate({ now = Date.now }: { now?: () => number } = {}): ProofGate {
  const key = randomBytes(32);
  const sign = (salt: string, expires: number) => createHmac("sha256", key).update(`${salt}.${expires}`).digest();
  // Two sets that take turns: a used salt stays for at least one lifetime, then is forgotten.
  let used = new Set<string>();
  let usedBefore = new Set<string>();
  let turnStart = now();
  let checking = 0;

  function forgetExpired(time: number) {
    if (time - turnStart < LIFETIME_MS) return;
    usedBefore = used;
    used = new Set();
    turnStart = time;
  }

  return {
    challenge() {
      const salt = randomBytes(16).toString("hex");
      const expires = now() + LIFETIME_MS;
      return { salt, expires, signature: sign(salt, expires).toString("hex") };
    },
    async accept({ salt, expires, signature, counter }) {
      const time = now();
      const expected = sign(salt, expires);
      const given = Buffer.from(signature, "hex");
      if (given.length !== expected.length || !timingSafeEqual(given, expected) || time >= expires) return false;
      forgetExpired(time);
      if (used.has(salt) || usedBefore.has(salt) || checking >= MAX_CHECKS_AT_ONCE) return false;
      // Marked before the slow check, so neither a copy sent at the same time nor a guess gets a second try.
      used.add(salt);
      checking += 1;
      try {
        return await isSolution(salt, counter);
      } finally {
        checking -= 1;
      }
    },
  };
}
