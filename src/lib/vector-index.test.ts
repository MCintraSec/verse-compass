import { describe, expect, test } from "vitest";
import { createTestDb, fakeEmbedder } from "./test-support";
import { assertIndexReady, buildIndex } from "./vector-index";

describe("buildIndex", () => {
  test("embeds every verse in every translation", async () => {
    const db = createTestDb();
    const added = await buildIndex(db, fakeEmbedder);
    expect(added).toBe(6);
    expect(() => assertIndexReady(db, fakeEmbedder)).not.toThrow();
  });

  test("resumes after an interruption instead of starting over", async () => {
    const db = createTestDb();
    let calls = 0;
    const flaky = {
      ...fakeEmbedder,
      embed: async (texts: string[]) => {
        if (++calls === 2) throw new Error("power cut");
        return fakeEmbedder.embed(texts);
      },
    };
    await expect(buildIndex(db, flaky, { batchSize: 2 })).rejects.toThrow("power cut");
    expect(() => assertIndexReady(db, fakeEmbedder)).toThrow(/incomplete/);

    expect(await buildIndex(db, fakeEmbedder, { batchSize: 2 })).toBe(4);
    expect(() => assertIndexReady(db, fakeEmbedder)).not.toThrow();
  });

  test("rebuilds from scratch when the model changes", async () => {
    const db = createTestDb();
    await buildIndex(db, fakeEmbedder);
    expect(await buildIndex(db, { ...fakeEmbedder, id: "fake@2" })).toBe(6);
  });
});

describe("assertIndexReady", () => {
  test("explains what to run when there is no index", () => {
    expect(() => assertIndexReady(createTestDb(), fakeEmbedder)).toThrow(/npm run embed/);
  });

  test("refuses vectors made by another model", async () => {
    const db = createTestDb();
    await buildIndex(db, fakeEmbedder);
    expect(() => assertIndexReady(db, { ...fakeEmbedder, id: "fake@2" })).toThrow(/fake@1/);
  });
});
