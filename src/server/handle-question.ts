import { isIPv6 } from "node:net";
import { AnthropicError } from "@anthropic-ai/sdk";
import { z } from "zod";
import type { Answer } from "../lib/find-verses";
import type { Language } from "../lib/language";
import { MAX_QUESTION_LENGTH } from "../lib/limits";
import type { Challenge } from "../lib/proof-work";
import { isExample, SITE_LANGUAGES, SITE_TEXT } from "../lib/site-text";
import type { ProofGate } from "./proof";
import type { RateLimiter } from "./rate-limit";

export type ApiResponse<T = Answer> =
  | { success: true; data: T; error: null }
  | { success: false; data: null; error: string };

const MAX_BODY_LENGTH = 4_000;
const bodySchema = z.object({
  question: z.string().trim().min(1).max(MAX_QUESTION_LENGTH),
  /** The language of the page, for words that exist in more than one. */
  language: z.enum(SITE_LANGUAGES).optional(),
  /** Missing for the examples, which are free. */
  proof: z
    .object({
      salt: z.string().length(32),
      expires: z.number().int(),
      signature: z.string().length(64),
      counter: z.number().int().min(0),
    })
    .optional(),
});

interface Dependencies {
  limiter: RateLimiter;
  /** Counts every proof sent, right or wrong, and never touches the day's searches. */
  attempts: RateLimiter;
  gate: ProofGate;
  readyAnswer: (question: string) => Promise<Answer | undefined>;
  findAnswer: (question: string, pageLanguage?: Language) => Promise<Answer>;
}

export async function handleQuestion(
  request: Request,
  { limiter, attempts, gate, readyAnswer, findAnswer }: Dependencies,
): Promise<Response> {
  // Browsers ask permission before another site can send JSON here, so this blocks
  // strangers' pages from spending our API budget through their visitors.
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return fail(415, "Send the question as JSON.");
  }
  const asked = await readBody(request);
  if (asked === null) {
    return fail(400, `Write between 1 and ${MAX_QUESTION_LENGTH} characters.`);
  }

  try {
    const ready = isExample(asked.question) ? await readyAnswer(asked.question) : undefined;
    if (ready) return respond(200, { success: true, data: ready, error: null });

    const client = clientAddress(request);
    const pause = attempts.check(client);
    if (pause > 0) return tooMany(pause);
    // Before the limiter: otherwise a script could use up everyone's day without doing the work.
    if (!asked.proof || !(await gate.accept(asked.proof))) {
      return fail(403, "The check against bots failed. Reload the page and try again.");
    }
    const wait = limiter.check(client);
    if (wait > 0) return tooMany(wait);
    return respond(200, { success: true, data: await findAnswer(asked.question, asked.language), error: null });
  } catch (error) {
    // The question stays out of the log: people write private things here.
    console.error(JSON.stringify({ event: "answer_failed", error: describe(error) }));
    return fail(503, SITE_TEXT.en.broken);
  }
}

export function handleChallenge(gate: ProofGate): Response {
  return respond<Challenge>(200, { success: true, data: gate.challenge(), error: null });
}

async function readBody(request: Request): Promise<z.infer<typeof bodySchema> | null> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_LENGTH) return null;
  const body = await request.text();
  if (body.length > MAX_BODY_LENGTH) return null;
  try {
    return bodySchema.parse(JSON.parse(body));
  } catch {
    return null;
  }
}

/**
 * The proxy in front of the app appends the address it saw, so the last entry is the only
 * one the visitor cannot forge.
 */
function clientAddress(request: Request): string {
  // Some proxies write an IPv4 address as ::ffff:203.0.113.9.
  const address = request.headers
    .get("x-forwarded-for")
    ?.split(",")
    .at(-1)
    ?.trim()
    .replace(/^::ffff:(?=\d+\.)/i, "");
  if (!address) return "unknown";
  return isIPv6(address) ? ipv6Network(address) : address;
}

/** One home or phone controls a whole /64 network, so each address in it is the same visitor. */
function ipv6Network(address: string): string {
  const [head = "", tail] = address.toLowerCase().split("::");
  const left = head === "" ? [] : head.split(":");
  const right = tail ? tail.split(":") : [];
  const gap = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length);
  return [...left, ...Array<string>(gap).fill("0"), ...right].slice(0, 4).join(":");
}

/** API errors may quote the request, so only their type and status are logged. */
function describe(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";
  // Not constructor.name, which the build shortens to a single letter.
  const { name } = error;
  if (error instanceof AnthropicError) {
    return "status" in error && error.status ? `${name} (HTTP ${error.status})` : name;
  }
  return `${name}: ${error.message.slice(0, 200)}`;
}

function tooMany(wait: number): Response {
  return fail(429, SITE_TEXT.en.tooManySearches(wait), { "Retry-After": String(wait) });
}

function fail(status: number, error: string, headers?: HeadersInit): Response {
  return respond(status, { success: false, data: null, error }, headers);
}

function respond<T = Answer>(status: number, body: ApiResponse<T>, headers?: HeadersInit): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}
