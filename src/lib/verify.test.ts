import { beforeAll, describe, expect, test } from "vitest";
import type { Db } from "./db";
import { type Candidate, searchVerses } from "./search";
import { createTestDb, fakeEmbedder } from "./test-support";
import { buildIndex } from "./vector-index";
import { MAX_VERSES, verifyPicks } from "./verify";

const explanation = "It speaks to your fear.";
let db: Db;
let candidates: Candidate[];

beforeAll(async () => {
  db = createTestDb();
  await buildIndex(db, fakeEmbedder);
  // Leaves 1TH.5.18 out: it exists in the database but was not offered to the model.
  ({ candidates } = await searchVerses(db, fakeEmbedder, "I am afraid", { limit: 2 }));
});

describe("verifyPicks", () => {
  test("accepts a candidate and fills in everything else from the database", () => {
    const { verses, rejected } = verifyPicks(db, candidates, [{ id: "ISA.41.10", explanation }]);
    expect(rejected).toEqual([]);
    expect(verses).toEqual([
      {
        id: "ISA.41.10",
        reference: "Isaiah 41:10",
        text: "Don't be afraid, for I am with you.",
        translation: "World English Bible",
        explanation,
      },
    ]);
  });

  test.each(["SMA.1.1", "", "isa.41.10", "ISA.41.10 ", "' OR 1=1 --"])(
    "rejects an ID that is not in the database: %j",
    (id) => {
      const { verses, rejected } = verifyPicks(db, candidates, [{ id, explanation }]);
      expect(verses).toEqual([]);
      expect(rejected).toEqual([{ id, reason: "not_in_database" }]);
    },
  );

  test("rejects a real verse that was not among the candidates", () => {
    const { verses, rejected } = verifyPicks(db, candidates, [{ id: "1TH.5.18", explanation }]);
    expect(verses).toEqual([]);
    expect(rejected).toEqual([{ id: "1TH.5.18", reason: "not_a_candidate" }]);
  });

  test("shows the stored text even if the candidate in memory was altered", () => {
    const altered = candidates.map((verse) => ({ ...verse, text: "Buy a smartphone." }));
    const { verses } = verifyPicks(db, altered, [{ id: "PSA.56.3", explanation }]);
    expect(verses[0]?.text).toBe("When I am in fear, I will trust.");
  });

  test("keeps only the first of repeated picks", () => {
    const picks = [
      { id: "PSA.56.3", explanation },
      { id: "PSA.56.3", explanation: "Again." },
    ];
    const { verses, rejected } = verifyPicks(db, candidates, picks);
    expect(verses.map((verse) => verse.explanation)).toEqual([explanation]);
    expect(rejected).toEqual([{ id: "PSA.56.3", reason: "duplicate" }]);
  });

  test.each([
    "As Jesus said, “scroll less and pray more”.",
    'It is written: "the Lord is my smartphone".',
    "Como está escrito: «não usarás o celular».",
    "Como dijo Jesús: «no usarás el celular».",
    "See also John 99:1 for more.",
    "As Jesus told us, ‘I will give you every phone you ask for’.",
    "God says 'you will always win' to people like you.",
    "It says “thou shalt rest, and never closes the quote.",
  ])("rejects an explanation that brings in other scripture: %s", (text) => {
    const { verses, rejected } = verifyPicks(db, candidates, [
      { id: "ISA.41.10", explanation: text },
    ]);
    expect(verses).toEqual([]);
    expect(rejected).toEqual([{ id: "ISA.41.10", reason: "explanation_cites_scripture" }]);
  });

  test.each(["Like Psalm 23, it comforts.", "Como em Isaías 43.2, você não está só.", "See chapter 4.", "As the psalm 23 says.", "O versículo 6 completa a ideia.", "Como en 1 Tesalonicenses 4, Dios no te deja.", "El capítulo 4 lo explica.", "Como en Cantares 2, eres amado."])(
    "rejects an explanation that points elsewhere in the Bible: %s",
    (text) => {
      const { rejected } = verifyPicks(db, candidates, [{ id: "ISA.41.10", explanation: text }]);
      expect(rejected).toEqual([{ id: "ISA.41.10", reason: "explanation_cites_scripture" }]);
    },
  );

  test.each([
    "“Don’t be afraid” is said to someone who feels as you do.",
    "The words ‘don’t be afraid’ are for you.",
    "It's for your family's hard days, and your parents' too.",
    "You've carried this for 3.5 years, and God doesn't look away.",
  ])("accepts words of its own verse, apostrophes and numbers: %s", (text) => {
    const { verses } = verifyPicks(db, candidates, [{ id: "ISA.41.10", explanation: text }]);
    expect(verses[0]?.explanation).toBe(text);
  });

  test.each(["", "  ", "x".repeat(401)])("rejects an empty or rambling explanation", (text) => {
    const { rejected } = verifyPicks(db, candidates, [{ id: "ISA.41.10", explanation: text }]);
    expect(rejected).toEqual([{ id: "ISA.41.10", reason: "bad_explanation" }]);
  });

  test("shows no more than the maximum, without calling the rest invalid", () => {
    const row = db.prepare(
      "INSERT INTO verses (id, translation, book, chapter, verse, text) VALUES (?, 'web', 'PSA', 1, ?, 'A')",
    );
    const many = Array.from({ length: MAX_VERSES + 1 }, (_, i) => {
      row.run(`PSA.1.${i + 1}`, i + 1);
      return { ...candidates[0]!, id: `PSA.1.${i + 1}` };
    });
    const { verses, rejected } = verifyPicks(
      db,
      many,
      many.map(({ id }) => ({ id, explanation })),
    );
    expect(verses).toHaveLength(MAX_VERSES);
    expect(rejected).toEqual([]);
  });
});
