import { useCallback, useRef, useState } from "react";
import type { Answer } from "../lib/find-verses";
import type { ApiResponse } from "../server/handle-question";

export type SearchState =
  | { phase: "idle" }
  | { phase: "searching"; question: string }
  | { phase: "answered"; answer: Answer }
  | { phase: "failed"; message: string; question: string };

const OFFLINE = "Could not reach the site. Check your connection and try again.";
const BROKEN = "The search is not working right now. Try again in a minute.";
const SLOW = "The search took too long. Try again in a minute.";
// Longer than the server's worst case: two Claude calls of up to 20 seconds, each retried once.
const REQUEST_TIMEOUT_MS = 90_000;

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

  return { state, search };
}

async function request(question: string, signal: AbortSignal): Promise<SearchState> {
  const failed = (message: string): SearchState => ({ phase: "failed", message, question });

  const response = await fetch("/api/verses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
  }).catch((error: unknown) => (error instanceof DOMException && error.name === "TimeoutError" ? "timeout" : null));
  if (response === "timeout") return failed(SLOW);
  if (!response) return failed(OFFLINE);

  // A proxy in front of the app may answer with an HTML error page instead of JSON.
  const body = (await response.json().catch(() => null)) as ApiResponse | null;
  if (!body) return failed(BROKEN);
  return body.success ? { phase: "answered", answer: body.data } : failed(body.error);
}
