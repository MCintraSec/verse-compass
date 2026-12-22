import { beforeAll, describe, expect, test } from "vitest";
import type { Db } from "./db";
import type { Language } from "./language";
import { MAX_QUESTION_LENGTH } from "./limits";
import { type Candidate, searchVerses } from "./search";
import { createTestDb, fakeEmbedder } from "./test-support";
import { buildIndex } from "./vector-index";

let db: Db;
beforeAll(async () => {
  db = createTestDb();
  await buildIndex(db, fakeEmbedder);
});

describe("searchVerses", () => {
  test("returns the closest verses first", async () => {
    const { candidates } = await searchVerses(db, fakeEmbedder, "thanks");
    expect(candidates[0]?.id).toBe("1TH.5.18");
    const distances = candidates.map((verse) => verse.distance);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    expect(distances[0]).toBeLessThan(distances.at(-1)!);
  });

  test("copies the text from the database", async () => {
    const { candidates } = await searchVerses(db, fakeEmbedder, "I am afraid", { limit: 2 });
    expect(candidates).toHaveLength(2);
    for (const verse of candidates) {
      const row = db
        .prepare("SELECT text FROM verses WHERE id = ? AND translation = ?")
        .get(verse.id, verse.translation);
      expect(row).toEqual({ text: verse.text });
    }
  });

  test("answers in the language of the question", async () => {
    const english = await searchVerses(db, fakeEmbedder, "I am afraid");
    expect(english.language).toBe("en");
    expect(english.candidates[0]?.reference).toMatch(/^(Isaiah|Psalm) /);

    const portuguese = await searchVerses(db, fakeEmbedder, "estou com medo");
    expect(portuguese.language).toBe("pt");
    expect(portuguese.candidates[0]?.reference).toMatch(/^(Isaías|Salmo) /);

    const spanish = await searchVerses(db, fakeEmbedder, "quiero dar gracias a Dios por todo");
    expect(spanish.language).toBe("es");
    expect(spanish.candidates[0]).toMatchObject({ reference: "1 Tesalonicenses 5:18", translation: "sbl" });
  });

  test("lets the caller force a language", async () => {
    const { language, candidates } = await searchVerses(db, fakeEmbedder, "I am afraid", {
      language: "pt",
    });
    expect(language).toBe("pt");
    expect(candidates.every((verse) => verse.translation === "pbm")).toBe(true);
  });

  test("also searches by extra phrases, keeping each verse's best match", async () => {
    const question = "I am afraid";
    const alone = await searchVerses(db, fakeEmbedder, question);
    const { candidates } = await searchVerses(db, fakeEmbedder, question, { phrases: ["thanks"] });

    const distanceOf = (list: Candidate[], id: string) =>
      list.find((verse) => verse.id === id)!.distance;
    expect(distanceOf(candidates, "1TH.5.18")).toBeLessThan(distanceOf(alone.candidates, "1TH.5.18"));
    expect(distanceOf(candidates, "ISA.41.10")).toBe(distanceOf(alone.candidates, "ISA.41.10"));
    expect(new Set(candidates.map((verse) => verse.id)).size).toBe(candidates.length);
  });

  test("gives every search text its turn, so one strong match cannot fill the list", async () => {
    const options = { phrases: ["thanks"], limit: 2 };
    const { candidates } = await searchVerses(db, fakeEmbedder, "I am afraid", options);
    // By distance alone, both places would go to the two verses about fear.
    expect(candidates.map(({ id }) => id)).toContain("1TH.5.18");
  });

  test("applies the limit after merging phrases", async () => {
    const options = { phrases: ["thanks"], limit: 2 };
    const { candidates } = await searchVerses(db, fakeEmbedder, "I am afraid", options);
    expect(candidates).toHaveLength(2);
  });

  test("a phrase never becomes part of the result", async () => {
    const phrases = ["Invented 9:99 Thou shalt thank thy smartphone"];
    const { candidates } = await searchVerses(db, fakeEmbedder, "I am afraid", { phrases });
    const stored = db.prepare("SELECT text FROM verses").pluck().all();
    for (const verse of candidates) expect(stored).toContain(verse.text);
  });

  test("rejects a language it does not have", async () => {
    const language = "xx" as Language;
    await expect(searchVerses(db, fakeEmbedder, "fear", { language })).rejects.toThrow(RangeError);
  });

  test.each(["", "   ", "x".repeat(MAX_QUESTION_LENGTH + 1)])("rejects invalid input", async (query) => {
    await expect(searchVerses(db, fakeEmbedder, query)).rejects.toThrow(RangeError);
  });

  test.each([0, 1.5, 101])("rejects limit %s", async (limit) => {
    await expect(searchVerses(db, fakeEmbedder, "fear", { limit })).rejects.toThrow(RangeError);
  });
});
