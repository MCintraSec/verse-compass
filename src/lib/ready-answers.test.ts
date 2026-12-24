import { describe, expect, test } from "vitest";
import saved from "./ready-answers.json";
import { loadReadyAnswers } from "./ready-answers";
import { SITE_LANGUAGES, SITE_TEXT, isExample } from "./site-text";
import { createTestDb } from "./test-support";

const EXAMPLES = SITE_LANGUAGES.flatMap((language) =>
  SITE_TEXT[language].examples.map((question) => ({ question, language })),
);

describe("the saved answers", () => {
  test("cover every example on the page, in its language", () => {
    expect(saved.map(({ question, language }) => ({ question, language }))).toEqual(EXAMPLES);
    for (const { picks } of saved) expect(picks.length).toBeGreaterThanOrEqual(3);
  });

  test("give the same scene to the same example in every language", () => {
    expect(saved.map(({ mood }) => mood)).toEqual(SITE_LANGUAGES.flatMap(() => ["calm", "mercy", "comfort"]));
  });

  test("hold no verse text, only IDs and explanations", () => {
    for (const pick of saved.flatMap(({ picks }) => picks)) {
      expect(Object.keys(pick).sort()).toEqual(["explanation", "id"]);
    }
  });
});

describe("loadReadyAnswers", () => {
  const db = createTestDb();
  const load = (picks: { id: string; explanation: string }[], language = "en", mood = "calm") =>
    loadReadyAnswers(db, [{ question: "q", language, mood, picks }]).get("q");

  test("reads the text from the database, in the language of the example", () => {
    const stored = db
      .prepare<[], { id: string; text: string }>(
        "SELECT v.id, v.text FROM verses v JOIN translations t ON t.code = v.translation WHERE t.language = 'pt' LIMIT 1",
      )
      .get()!;
    const answer = load([{ id: stored.id, explanation: "Fala de esperança." }], "pt");
    expect(answer).toMatchObject({ status: "found", language: "pt", showHelplines: false });
    expect(answer!.verses).toMatchObject([{ id: stored.id, text: stored.text, explanation: "Fala de esperança." }]);
  });

  test("holds saved answers to the same checks as live ones", () => {
    const { id } = db.prepare<[], { id: string }>("SELECT id FROM verses LIMIT 1").get()!;
    expect(load([{ id: "XXX.1.1", explanation: "Made up." }])).toBeUndefined();
    expect(load([{ id, explanation: "As John 99:9 says." }])).toBeUndefined();
    expect(load([{ id, explanation: "Near." }], "en", "calm")?.mood).toBe("calm");
    expect(load([{ id, explanation: "Near." }], "en", "volcano")?.mood).toBe("dawn");
  });
});

describe("isExample", () => {
  test("knows the examples of every language and nothing else", () => {
    for (const { question } of EXAMPLES) expect(isExample(question)).toBe(true);
    expect(isExample("I'm afraid of losing my job!")).toBe(false);
  });
});
