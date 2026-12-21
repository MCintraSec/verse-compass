import { BadRequestError } from "@anthropic-ai/sdk";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Answer } from "../lib/find-verses";
import { handleQuestion } from "./handle-question";

const answer: Answer = { status: "none", language: "en", verses: [], showHelplines: false };
const allow = { check: vi.fn(() => 0) };
const findAnswer = vi.fn(async (_question: string) => answer);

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
    const response = await handleQuestion(post({ question: "  I'm afraid " }), {
      limiter: allow,
      findAnswer,
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ success: true, data: answer, error: null });
    expect(findAnswer).toHaveBeenCalledWith("I'm afraid");
  });

  test.each([
    ["empty", { question: "  " }],
    ["too long", { question: "x".repeat(501) }],
    ["not text", { question: 42 }],
    ["missing", {}],
    ["not JSON", "{oops"],
    ["a huge body", { question: "hi", padding: "x".repeat(5_000) }],
  ])("refuses a question that is %s before spending anything", async (_name, body) => {
    const response = await handleQuestion(post(body), { limiter: allow, findAnswer });
    expect(response.status).toBe(400);
    expect(allow.check).not.toHaveBeenCalled();
    expect(findAnswer).not.toHaveBeenCalled();
  });

  test("refuses a form sent from another site", async () => {
    const request = post({ question: "hi" }, { "content-type": "text/plain" });
    const response = await handleQuestion(request, { limiter: allow, findAnswer });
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
    const response = await handleQuestion(post({ question: "hi" }), {
      limiter: { check: () => seconds },
      findAnswer,
    });
    expect((await response.json()).error).toBe(message);
  });

  test("tells a limited client how long to wait", async () => {
    const response = await handleQuestion(post({ question: "hi" }), {
      limiter: { check: () => 30 },
      findAnswer,
    });
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("30");
    expect(findAnswer).not.toHaveBeenCalled();
  });

  test("identifies the client by the address the proxy added, not by a forged one", async () => {
    const request = post({ question: "hi" }, { "x-forwarded-for": "1.1.1.1, 203.0.113.9" });
    await handleQuestion(request, { limiter: allow, findAnswer });
    expect(allow.check).toHaveBeenCalledWith("203.0.113.9");
  });

  test.each([
    ["2001:db8:1:2:aaaa::1", "2001:db8:1:2"],
    ["2001:db8::1", "2001:db8:0:0"],
    ["2001:DB8:1:2:3:4:5:6", "2001:db8:1:2"],
  ])("treats an IPv6 network as one visitor: %s", async (address, client) => {
    const request = post({ question: "hi" }, { "x-forwarded-for": address });
    await handleQuestion(request, { limiter: allow, findAnswer });
    expect(allow.check).toHaveBeenCalledWith(client);
  });

  test("does not merge visitors whose IPv4 address the proxy writes in IPv6 form", async () => {
    const request = post({ question: "hi" }, { "x-forwarded-for": "::ffff:203.0.113.9" });
    await handleQuestion(request, { limiter: allow, findAnswer });
    expect(allow.check).toHaveBeenCalledWith("203.0.113.9");
  });

  test("logs API errors by status only, since they may quote the request", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await handleQuestion(post({ question: "hi" }), {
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
    const response = await handleQuestion(post({ question: "my secret" }), {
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
});
