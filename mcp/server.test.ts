import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import type { Db } from "../src/lib/db";
import type { Embedder } from "../src/lib/embeddings";
import { createTestDb, fakeEmbedder } from "../src/lib/test-support";
import { buildIndex } from "../src/lib/vector-index";
import { createVerseServer } from "./server";

let db: Db;
beforeAll(async () => {
  db = createTestDb();
  await buildIndex(db, fakeEmbedder);
});

const cleanUps: (() => Promise<void>)[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const cleanUp of cleanUps.splice(0)) await cleanUp();
});

/** A real client talking to the real server, without a network. */
async function connect(options: Partial<Parameters<typeof createVerseServer>[0]> = {}) {
  const handler = createMcpHandler(() => createVerseServer({ db, embedder: fakeEmbedder, country: "BR", ...options }));
  const client = new Client({ name: "test", version: "1.0.0" }, { versionNegotiation: { mode: "auto" } });
  await client.connect(
    new StreamableHTTPClientTransport(new URL("http://test.local/mcp"), {
      fetch: (url, init) => handler.fetch(new Request(url, init)),
    }),
  );
  cleanUps.push(async () => {
    await client.close();
    await handler.close();
  });
  return async (name: string, args: Record<string, unknown>) => {
    const { content, structuredContent, isError } = await client.callTool({ name, arguments: args });
    const texts = content.map((block) => (block.type === "text" ? block.text : ""));
    return { texts, data: structuredContent as Record<string, any>, isError: isError ?? false };
  };
}

describe("find_verses", () => {
  test("returns candidates with the text of the database", async () => {
    const call = await connect();
    const { texts, data } = await call("find_verses", { situation: "I am afraid of the dark", limit: 2 });

    expect(data.language).toBe("en");
    expect(data.help).toBeUndefined();
    expect(data.candidates).toHaveLength(2);
    for (const { id, text } of data.candidates) {
      expect(db.prepare("SELECT text FROM verses WHERE id = ? AND translation = 'web'").pluck().get(id)).toBe(text);
    }
    expect(texts).toContain("Psalm 56:3 (World English Bible) [PSA.56.3]\nWhen I am in fear, I will trust.");
  });

  test("searches with the assistant's phrases and never returns them", async () => {
    const call = await connect();
    const result = await call("find_verses", { situation: "a hard week", phrases: ["we give thanks"], limit: 2 });

    expect(result.data.candidates.map(({ id }: { id: string }) => id)).toContain("1TH.5.18");
    expect(JSON.stringify(result)).not.toContain("we give thanks");
  });

  test("answers in the language asked for", async () => {
    const call = await connect();
    const { data } = await call("find_verses", { situation: "miedo", language: "es", limit: 1 });
    expect(data.candidates[0].translation).toBe("Santa Biblia libre para el mundo");
  });

  test.each([
    ["the words say so", { situation: "não quero mais viver" }],
    ["the assistant says so", { situation: "estou muito cansado de tudo", may_be_in_danger: true }],
  ])("puts help first when %s", async (_reason, args) => {
    const call = await connect();
    const { texts, data } = await call("find_verses", args);

    expect(texts[0]).toBe(data.help);
    expect(data.help).toContain("188 (CVV)");
    expect(data.candidates.length).toBeGreaterThan(0);
  });

  test("points to the directory when the country is not known", async () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
      ...new Intl.DateTimeFormat().resolvedOptions(),
      timeZone: "Europe/Paris",
    });
    const call = await connect({ country: undefined });
    const { data } = await call("find_verses", { situation: "I want to die" });
    expect(data.help).toContain("call your local emergency number");
    expect(data.help).toContain("https://findahelpline.com");
  });

  test("still gives help when the search breaks, and keeps the words out of the log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken: Embedder = { ...fakeEmbedder, embed: () => Promise.reject(new Error("I want to die")) };
    const call = await connect({ embedder: broken });
    const { texts, isError } = await call("find_verses", { situation: "I want to die" });

    expect(isError).toBe(true);
    expect(texts[0]).toContain("188 (CVV)");
    expect(log.mock.calls).toEqual([["find_verses failed: Error"]]);
  });

  test.each([{ situation: "  " }, { situation: "x".repeat(501) }, { situation: "sad", limit: 31 }, { situation: "sad", language: "fr" }])(
    "refuses bad input: %j",
    async (args) => {
      const call = await connect();
      expect((await call("find_verses", args)).isError).toBe(true);
    },
  );
});

describe("get_verse", () => {
  test("reads a verse word for word", async () => {
    const call = await connect();
    const { texts, data } = await call("get_verse", { reference: "Salmo 56:3", language: "pt" });
    expect(data.verse.text).toBe("Quando eu tiver medo, confiarei em Deus.");
    expect(texts).toEqual(["Salmo 56:3 (Bíblia Portuguesa Mundial) [PSA.56.3]\nQuando eu tiver medo, confiarei em Deus."]);
  });

  test.each([
    ["Psalm 151:4", "no_such_verse", /does not exist/],
    ["Hesitations 4:1", "not_understood", /Could not tell/],
  ])("gives no text for %s", async (reference, status, message) => {
    const call = await connect();
    const { texts, data } = await call("get_verse", { reference });
    expect(data).toEqual({ status });
    expect(texts[0]).toMatch(message);
  });
});
