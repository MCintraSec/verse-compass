/** Shared by the browser and the server, so this file must not import server code. */

export interface Challenge {
  salt: string;
  /** Server time in milliseconds. */
  expires: number;
  signature: string;
}

export interface Proof extends Challenge {
  counter: number;
}

// PBKDF2 is slow by design, and a browser runs it as fast as a bot's own program on the same
// processor. A graphics card is far faster, so the limits, not this, are what caps the spending.
const ITERATIONS = 50_000;
/** One counter in 16 is a solution. With one in 64, an unlucky search waited over 4 seconds on a laptop. */
const ZERO_BITS = 4;
const AT_ONCE = 4;

/** Tries counters from 0 up. Browsers do the math off the page's thread, so typing stays smooth. */
export async function solve(challenge: Challenge, signal?: AbortSignal): Promise<Proof> {
  for (let start = 0; ; start += AT_ONCE) {
    signal?.throwIfAborted();
    const counters = Array.from({ length: AT_ONCE }, (_, index) => start + index);
    const solved = await Promise.all(counters.map((counter) => isSolution(challenge.salt, counter)));
    const found = solved.indexOf(true);
    if (found !== -1) return { ...challenge, counter: start + found };
  }
}

export async function isSolution(salt: string, counter: number): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(String(counter)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: ITERATIONS },
    key,
    8,
  );
  return new Uint8Array(bits)[0]! >> (8 - ZERO_BITS) === 0;
}
