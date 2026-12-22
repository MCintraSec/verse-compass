import { useCallback, useRef, useState } from "react";
import type { Answer } from "../lib/find-verses";
import type { SiteText } from "../lib/site-text";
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
const DEFAULT_WAIT_SECONDS = 60;

export function useVerseSearch() {
  const [state, setState] = useState<SearchState>({ phase: "idle" });
  const latest = useRef<AbortController | null>(null);

  const search = useCallback(async (question: string) => {
    latest.current?.abort();
    const controller = new AbortController();
    latest.current = controller;
    setState({ phase: "searching", question });
    const next = await request(question, controller.signal);
    if (!controller.signal.aborted) setState(next);
  }, []);

  const reset = useCallback(() => setState({ phase: "idle" }), []);

  return { state, search, reset };
}

export function failureMessage(failure: Failure, text: SiteText): string {
  return failure.kind === "limited" ? text.tooManySearches(failure.waitSeconds) : text[failure.kind];
}

async function request(question: string, signal: AbortSignal): Promise<SearchState> {
  const failed = (failure: Failure): SearchState => ({ phase: "failed", question, failure });

  const response = await fetch("/api/verses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
  }).catch((error: unknown) => (error instanceof DOMException && error.name === "TimeoutError" ? "timeout" : null));
  if (response === "timeout") return failed({ kind: "slow" });
  if (!response) return failed({ kind: "offline" });
  if (response.status === 429) {
    const waitSeconds = Number(response.headers.get("Retry-After")) || DEFAULT_WAIT_SECONDS;
    return failed({ kind: "limited", waitSeconds });
  }

  // A proxy in front of the app may answer with an HTML error page instead of JSON.
  const body = (await response.json().catch(() => null)) as ApiResponse | null;
  return body?.success ? { phase: "answered", question, answer: body.data } : failed({ kind: "broken" });
}
