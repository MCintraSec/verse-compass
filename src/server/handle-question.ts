import { isIPv6 } from "node:net";
import { AnthropicError } from "@anthropic-ai/sdk";
import { z } from "zod";
import type { Answer } from "../lib/find-verses";
import { MAX_QUESTION_LENGTH } from "../lib/limits";
import type { RateLimiter } from "./rate-limit";

export type ApiResponse =
  | { success: true; data: Answer; error: null }
  | { success: false; data: null; error: string };

const MAX_BODY_LENGTH = 4_000;
const MINUTE_SECONDS = 60;
const HOUR_SECONDS = 3600;
const bodySchema = z.object({ question: z.string().trim().min(1).max(MAX_QUESTION_LENGTH) });

interface Dependencies {
  limiter: RateLimiter;
  findAnswer: (question: string) => Promise<Answer>;
}

export async function handleQuestion(
  request: Request,
  { limiter, findAnswer }: Dependencies,
): Promise<Response> {
  // Browsers ask permission before another site can send JSON here, so this blocks
  // strangers' pages from spending our API budget through their visitors.
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return fail(415, "Send the question as JSON.");
  }
  const question = await readQuestion(request);
  if (question === null) {
    return fail(400, `Write between 1 and ${MAX_QUESTION_LENGTH} characters.`);
  }

  const wait = limiter.check(clientAddress(request));
  if (wait > 0) {
    return fail(429, limitMessage(wait), { "Retry-After": String(wait) });
  }

  try {
    return respond(200, { success: true, data: await findAnswer(question), error: null });
  } catch (error) {
    // The question stays out of the log: people write private things here.
    console.error(JSON.stringify({ event: "answer_failed", error: describe(error) }));
    return fail(503, "The search is not working right now. Try again in a minute.");
  }
}

/** Only a daily limit makes anyone wait more than a minute. */
function limitMessage(wait: number): string {
  if (wait <= MINUTE_SECONDS) return "Too many searches for now. Wait a minute and try again.";
  const time =
    wait > HOUR_SECONDS
      ? `${Math.ceil(wait / HOUR_SECONDS)} hours`
      : `${Math.ceil(wait / MINUTE_SECONDS)} minutes`;
  return `Today's searches are used up. Try again in ${time}.`;
}

async function readQuestion(request: Request): Promise<string | null> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_LENGTH) return null;
  const body = await request.text();
  if (body.length > MAX_BODY_LENGTH) return null;
  try {
    return bodySchema.parse(JSON.parse(body)).question;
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

function fail(status: number, error: string, headers?: HeadersInit): Response {
  return respond(status, { success: false, data: null, error }, headers);
}

function respond(status: number, body: ApiResponse, headers?: HeadersInit): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}
