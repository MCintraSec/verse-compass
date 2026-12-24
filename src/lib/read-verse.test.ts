import { afterAll, describe, expect, test } from "vitest";
import { lookUpVerse, readVerse } from "./read-verse";
import { createTestDb } from "./test-support";

const db = createTestDb();
db.exec(`
  INSERT INTO books VALUES ('JDG', 7, 'Judges', 'Juízes', 'Jueces'), ('JUD', 65, 'Jude', 'Judas', 'Judas'),
    ('JOB', 18, 'Job', 'Jó', 'Job'), ('JHN', 43, 'John', 'João', 'Juan'),
    ('PHP', 50, 'Philippians', 'Filipenses', 'Filipenses'), ('PHM', 57, 'Philemon', 'Filemom', 'Filemón');
  INSERT INTO verses (id, translation, book, chapter, verse, text) VALUES ('JOB.3.1', 'pbm', 'JOB', 3, 1, 'Depois disso Jó falou.');
`);
afterAll(() => db.close());

test("readVerse gives nothing for a verse that does not exist", () => {
  expect(readVerse(db, "PSA.56.3", "web")?.text).toBe("When I am in fear, I will trust.");
  expect(readVerse(db, "PSA.151.1", "web")).toBeUndefined();
});

describe("lookUpVerse", () => {
  test.each(["Psalm 56:3", "psalms 56:3", "Salmo 56.3", "Salmos 56:3", "PSA.56.3", " ps 56 : 3 "])("understands %s", (reference) => {
    expect(lookUpVerse(db, reference, "en")).toMatchObject({ status: "found", verse: { reference: "Psalm 56:3" } });
  });

  test.each(["1 Thessalonians 5:18", "1thess 5:18", "1 Tessalonicenses 5.18", "1TH.5.18"])("understands %s", (reference) => {
    expect(lookUpVerse(db, reference, "es")).toMatchObject({ status: "found", verse: { id: "1TH.5.18", text: "Dad gracias en todo." } });
  });

  test("answers in the language asked for", () => {
    expect(lookUpVerse(db, "Isaiah 41:10", "pt")).toEqual({
      status: "found",
      verse: { id: "ISA.41.10", reference: "Isaías 41:10", text: "Não tema, não tenha medo.", translation: "Bíblia Portuguesa Mundial" },
    });
  });

  test("says when the verse does not exist", () => {
    expect(lookUpVerse(db, "Psalm 151:4", "en")).toEqual({ status: "no_such_verse" });
  });

  test("tells Jó from Jo, which is short for João", () => {
    expect(lookUpVerse(db, "Jó 3:1", "pt")).toMatchObject({ status: "found", verse: { id: "JOB.3.1" } });
    expect(lookUpVerse(db, "Jo 3:1", "pt")).toEqual({ status: "not_understood" });
  });

  test.each(["Phil 4:6", "Jd 1:3", "Jud 1:3", "Hesitations 4:1", "Psalm 56", "Psalm 56:3-5", "56:3", "love"])("does not guess what %s means", (reference) => {
    expect(lookUpVerse(db, reference, "en")).toEqual({ status: "not_understood" });
  });
});
