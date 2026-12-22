import { useCallback, useRef, useState } from "react";
import type { Answer } from "../lib/find-verses";
import type { Language } from "../lib/language";
import { type Challenge, type Proof, solve } from "../lib/proof-work";
import { isExample, type SiteText } from "../lib/site-text";
import type { ApiResponse } from "../server/handle-question";

/** Kept as data, not as a sentence, so the message follows the page's language. */
export type Failure = { kind: "offline" | "broken" | "slow" } | { kind: "limited"; waitSeconds: number };

export type SearchState =
  | { phase: "idle" }
  | { phase: "searching"; question: string }
  | { phase: "answered"; question: string; answer: Answer }
  | { phase: "failed"; question: string; failure: Failure };

// Longer than the server's worst case: two Claude calls of up to 20 seconds, each retried once.
const REQUEST_TIMEOUT_MS = 90_000;
const PROOF_TIMEOUT_MS = 45_000;
const DEFAULT_WAIT_SECONDS = 60;

export function useVerseSearch() {
  const [state, setState] = useState<SearchState>({ phase: "idle" });
  const latest = useRef<AbortController | null>(null);

  const search = useCallback(async (question: string, pageLanguage: Language) => {
    latest.current?.abort();
    const controller = new AbortController();
    latest.current = controller;
    setState({ phase: "searching", question });
    const next = await request(question, pageLanguage, controller.signal);
    if (!controller.signal.aborted) setState(next);
  }, []);

  const reset = useCallback(() => setState({ phase: "idle" }), []);

  return { state, search, reset };
}

export function failureMessage(failure: Failure, text: SiteText): string {
  return failure.kind === "limited" ? text.tooManySearches(failure.waitSeconds) : text[failure.kind];
}

async function request(question: string, language: Language, cancelled: AbortSignal): Promise<SearchState> {
  const failed = (failure: Failure): SearchState => ({ phase: "failed", question, failure });
  const send = async (proof?: Proof) =>
    fetch("/api/verses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, language, proof }),
      signal: withTimeout(cancelled, REQUEST_TIMEOUT_MS),
    });

  try {
    let response = await send(isExample(question) ? undefined : await getProof(cancelled));
    // The challenge expired or the server restarted. One new try is enough.
    if (response.status === 403) response = await send(await getProof(cancelled));
    if (response.status === 429) {
      const waitSeconds = Number(response.headers.get("Retry-After")) || DEFAULT_WAIT_SECONDS;
      return failed({ kind: "limited", waitSeconds });
    }
    const body = await readJson<Answer>(response);
    return body?.success ? { phase: "answered", question, answer: body.data } : failed({ kind: "broken" });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") return failed({ kind: "slow" });
    return failed({ kind: error instanceof NoProofError ? "broken" : "offline" });
  }
}

class NoProofError extends Error {}

/** AbortSignal.any does the same, but browsers from before 2024 may not have it. */
function withTimeout(cancelled: AbortSignal, milliseconds: number): AbortSignal {
  const controller = new AbortController();
  cancelled.addEventListener("abort", () => controller.abort(cancelled.reason));
  setTimeout(() => controller.abort(new DOMException("Took too long", "TimeoutError")), milliseconds);
  return controller.signal;
}

/** A small calculation that shows the server a browser is asking. See src/server/proof.ts. */
async function getProof(cancelled: AbortSignal): Promise<Proof> {
  const signal = withTimeout(cancelled, PROOF_TIMEOUT_MS);
  const body = await readJson<Challenge>(await fetch("/api/verses", { signal }));
  if (!body?.success) throw new NoProofError();
  return solve(body.data, signal).catch((error: unknown) => {
    // Anything but a timeout means this browser cannot do the calculation.
    throw error instanceof DOMException ? error : new NoProofError();
  });
}

/** A proxy in front of the app may answer with an HTML error page instead of JSON. */
async function readJson<T>(response: Response): Promise<ApiResponse<T> | null> {
  return response.json().catch(() => null);
}
