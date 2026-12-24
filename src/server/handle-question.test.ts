import { BadRequestError } from "@anthropic-ai/sdk";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Answer } from "../lib/find-verses";
import { SITE_TEXT } from "../lib/site-text";
import { handleChallenge, handleQuestion } from "./handle-question";

const answer: Answer = { status: "none", language: "en", verses: [], showHelplines: false, mood: "dawn" };
const allow = { check: vi.fn(() => 0) };
const findAnswer = vi.fn(async (_question: string, _pageLanguage?: string) => answer);
const readyAnswer = vi.fn(async (_question: string): Promise<Answer | undefined> => undefined);
const challenge = { salt: "a".repeat(32), expires: 1, signature: "b".repeat(64) };
const proof = { ...challenge, counter: 3 };
const gate = { challenge: () => challenge, accept: vi.fn(async () => true) };
const free = { gate, readyAnswer, attempts: { check: () => 0 } };

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/verses", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.restoreAllMocks());

describe("handleQuestion", () => {
  test("answers a valid question", async () => {
    const response = await handleQuestion(post({ proof, question: "  I'm afraid " }), {
      ...free,
      limiter: allow,
      findAnswer,
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ success: true, data: answer, error: null });
    expect(findAnswer).toHaveBeenCalledWith("I'm afraid", undefined);
  });

  test("passes on the language of the page", async () => {
    await handleQuestion(post({ proof, question: "luto", language: "es" }), { ...free, limiter: allow, findAnswer });
    expect(findAnswer).toHaveBeenCalledWith("luto", "es");
  });

  test.each([
    ["empty", { question: "  " }],
    ["too long", { question: "x".repeat(501) }],
    ["not text", { question: 42 }],
    ["missing", {}],
    ["from an unknown page language", { question: "hi", language: "xx" }],
    ["not JSON", "{oops"],
    ["a huge body", { question: "hi", padding: "x".repeat(5_000) }],
  ])("refuses a question that is %s before spending anything", async (_name, body) => {
    const response = await handleQuestion(post(body), { ...free, limiter: allow, findAnswer });
    expect(response.status).toBe(400);
    expect(allow.check).not.toHaveBeenCalled();
    expect(findAnswer).not.toHaveBeenCalled();
  });

  test("refuses a form sent from another site", async () => {
    const request = post({ proof, question: "hi" }, { "content-type": "text/plain" });
    const response = await handleQuestion(request, { ...free, limiter: allow, findAnswer });
    expect(response.status).toBe(415);
    expect(findAnswer).not.toHaveBeenCalled();
  });

  test.each([
    [45, "Too many searches for now. Wait a minute and try again."],
    [90, "Today's searches are used up. Try again in 2 minutes."],
    [45 * 60, "Today's searches are used up. Try again in 45 minutes."],
    [60 * 60, "Today's searches are used up. Try again in 60 minutes."],
    [9 * 60 * 60 - 5, "Today's searches are used up. Try again in 9 hours."],
  ])("says how long to wait when %i seconds are left", async (seconds, message) => {
    const response = await handleQuestion(post({ proof, question: "hi" }), {
      ...free,
      limiter: { check: () => seconds },
      findAnswer,
    });
    expect((await response.json()).error).toBe(message);
  });

  test("tells a limited client how long to wait", async () => {
    const response = await handleQuestion(post({ proof, question: "hi" }), {
      ...free,
      limiter: { check: () => 30 },
      findAnswer,
    });
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("30");
    expect(findAnswer).not.toHaveBeenCalled();
  });

  test("identifies the client by the address the proxy added, not by a forged one", async () => {
    const request = post({ proof, question: "hi" }, { "x-forwarded-for": "1.1.1.1, 203.0.113.9" });
    await handleQuestion(request, { ...free, limiter: allow, findAnswer });
    expect(allow.check).toHaveBeenCalledWith("203.0.113.9");
  });

  test.each([
    ["2001:db8:1:2:aaaa::1", "2001:db8:1:2"],
    ["2001:db8::1", "2001:db8:0:0"],
    ["2001:DB8:1:2:3:4:5:6", "2001:db8:1:2"],
  ])("treats an IPv6 network as one visitor: %s", async (address, client) => {
    const request = post({ proof, question: "hi" }, { "x-forwarded-for": address });
    await handleQuestion(request, { ...free, limiter: allow, findAnswer });
    expect(allow.check).toHaveBeenCalledWith(client);
  });

  test("does not merge visitors whose IPv4 address the proxy writes in IPv6 form", async () => {
    const request = post({ proof, question: "hi" }, { "x-forwarded-for": "::ffff:203.0.113.9" });
    await handleQuestion(request, { ...free, limiter: allow, findAnswer });
    expect(allow.check).toHaveBeenCalledWith("203.0.113.9");
  });

  test("logs API errors by status only, since they may quote the request", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await handleQuestion(post({ proof, question: "hi" }), {
      ...free,
      limiter: allow,
      findAnswer: async () => {
        throw new BadRequestError(400, undefined, "my secret", new Headers());
      },
    });
    expect(String(error.mock.calls[0])).toContain("BadRequestError (HTTP 400)");
    expect(String(error.mock.calls[0])).not.toContain("my secret");
  });

  test("hides internal errors from the visitor and the question from the log", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await handleQuestion(post({ proof, question: "my secret" }), {
      ...free,
      limiter: allow,
      findAnswer: async () => {
        throw new Error("invalid x-api-key");
      },
    });
    expect(response.status).toBe(503);
    expect(JSON.stringify(await response.json())).not.toContain("api-key");
    expect(String(error.mock.calls[0])).toContain("invalid x-api-key");
    expect(String(error.mock.calls[0])).not.toContain("my secret");
  });

  test.each([
    ["missing", { question: "hi" }],
    ["wrong", { question: "hi", proof }],
  ])("refuses a %s proof without using up the day's searches", async (_name, body) => {
    gate.accept.mockResolvedValueOnce(false);
    const response = await handleQuestion(post(body), { ...free, limiter: allow, findAnswer });
    expect(response.status).toBe(403);
    expect(allow.check).not.toHaveBeenCalled();
    expect(findAnswer).not.toHaveBeenCalled();
    gate.accept.mockReset().mockResolvedValue(true);
  });

  test.each([
    ["a short salt", { ...proof, salt: "a" }],
    ["a negative counter", { ...proof, counter: -1 }],
    ["text for a counter", { ...proof, counter: "3" }],
  ])("refuses a proof with %s", async (_name, broken) => {
    const response = await handleQuestion(post({ question: "hi", proof: broken }), { ...free, limiter: allow, findAnswer });
    expect(response.status).toBe(400);
    expect(gate.accept).not.toHaveBeenCalled();
  });

  test("stops a visitor who sends too many proofs before checking another", async () => {
    const attempts = { check: () => 20 };
    const response = await handleQuestion(post({ question: "hi", proof }), { ...free, attempts, limiter: allow, findAnswer });
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("20");
    expect(gate.accept).not.toHaveBeenCalled();
    expect(allow.check).not.toHaveBeenCalled();
  });

  const example = SITE_TEXT.en.examples[0]!;

  test("answers an example for free, even when the day's searches are used up", async () => {
    readyAnswer.mockResolvedValueOnce(answer);
    const response = await handleQuestion(post({ question: example }), { ...free, limiter: { check: () => 900 }, findAnswer });
    expect(response.status).toBe(200);
    expect((await response.json()).data).toEqual(answer);
    expect(findAnswer).not.toHaveBeenCalled();
  });

  test("treats an example with no ready answer like any question", async () => {
    const refused = await handleQuestion(post({ question: example }), { ...free, limiter: allow, findAnswer });
    expect(refused.status).toBe(403);
    await handleQuestion(post({ question: example, proof }), { ...free, limiter: allow, findAnswer });
    expect(findAnswer).toHaveBeenCalledOnce();
  });
});

describe("handleChallenge", () => {
  test("hands out a challenge that no proxy may keep", async () => {
    const response = handleChallenge(gate);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ success: true, data: challenge, error: null });
  });
});
