import { beforeAll, describe, expect, test, vi } from "vitest";
import type { Db } from "./db";
import { type Dependencies, findVerses } from "./find-verses";
import { createTestDb, fakeEmbedder } from "./test-support";
import { buildIndex } from "./vector-index";
import { ModelDeclinedError, type Pick, type VerseModel } from "./verse-model";

const declined = () => Promise.reject(new ModelDeclinedError());

let db: Db;
beforeAll(async () => {
  db = createTestDb();
  await buildIndex(db, fakeEmbedder);
});

function setUp(picks: Pick[], overrides: Partial<VerseModel> = {}) {
  const model: VerseModel = {
    plan: async () => ({ phrases: ["courage in fear"], inCrisis: false, mood: "calm" }),
    pick: async () => picks,
    ...overrides,
  };
  const onRejected = vi.fn();
  const deps: Dependencies = { db, embedder: fakeEmbedder, model, onRejected };
  return { deps, onRejected };
}

describe("findVerses", () => {
  test("a model that invents verses gets nothing invented onto the screen", async () => {
    const liar = [
      { id: "SMA.1.1", explanation: "Jesus speaks about smartphones here." },
      { id: "JHN.99.9", explanation: "A verse just for you." },
      { id: "PSA.56.3", explanation: 'As it says, "thou shalt log off".' },
      { id: "ISA.41.10", explanation: "You do not face this alone." },
    ];
    const { deps, onRejected } = setUp(liar);
    const { answer } = await findVerses(deps, "I am afraid");

    expect(answer.status).toBe("found");
    expect(answer.verses.map(({ id }) => id)).toEqual(["ISA.41.10"]);
    const stored = db.prepare("SELECT text FROM verses").pluck().all();
    expect(stored).toContain(answer.verses[0]!.text);
    expect(onRejected.mock.calls.map(([rejection]) => rejection.reason)).toEqual([
      "not_in_database",
      "not_in_database",
      "explanation_cites_scripture",
    ]);
  });

  test("says nothing fits when every pick was invented", async () => {
    const { deps } = setUp([{ id: "SMA.1.1", explanation: "Made up." }]);
    const { answer } = await findVerses(deps, "I am afraid");
    expect(answer).toMatchObject({ status: "none", verses: [] });
  });

  test("says nothing fits when the model finds nothing", async () => {
    const { deps } = setUp([]);
    expect((await findVerses(deps, "I am afraid")).answer.status).toBe("none");
  });

  test("offers the model exactly the verses that search found, in the person's language", async () => {
    const pick = vi.fn(async () => []);
    const { deps } = setUp([], { pick });
    const { trace } = await findVerses(deps, "estou com medo");
    expect(pick).toHaveBeenCalledWith("estou com medo", "pt", trace.candidates);
    expect(trace.candidates.every(({ translation }) => translation === "pbm")).toBe(true);
  });

  test("answers in Spanish, with the reference and the text of the Spanish Bible", async () => {
    const { deps } = setUp([{ id: "1TH.5.18", explanation: "Habla de agradecer en todo." }]);
    const { answer } = await findVerses(deps, "quiero dar gracias a Dios por todo");
    expect(answer.language).toBe("es");
    expect(answer.verses).toEqual([
      {
        id: "1TH.5.18",
        reference: "1 Tesalonicenses 5:18",
        text: "Dad gracias en todo.",
        translation: "Santa Biblia libre para el mundo",
        explanation: "Habla de agradecer en todo.",
      },
    ]);
  });

  test("uses the page's language for a word that exists in more than one", async () => {
    const { deps } = setUp([]);
    expect((await findVerses(deps, "luto", "es")).answer.language).toBe("es");
    expect((await findVerses(deps, "luto", "pt")).answer.language).toBe("pt");
  });

  test("searches with the planned phrases", async () => {
    const { deps } = setUp([], { plan: async () => ({ phrases: ["thanks"], inCrisis: false, mood: "calm" }) });
    const { trace } = await findVerses(deps, "I am afraid");
    expect(trace.candidates.find(({ id }) => id === "1TH.5.18")?.distance).toBeCloseTo(0);
  });

  test("does not pay for a second call when the plan finds nothing to search for", async () => {
    const pick = vi.fn(async () => []);
    const plan: VerseModel["plan"] = async () => ({ phrases: [], inCrisis: false, mood: "calm" });
    const { deps } = setUp([], { plan, pick });
    const { answer } = await findVerses(deps, "what is the capital of Australia?");
    expect(answer).toMatchObject({ status: "none", verses: [], showHelplines: false });
    expect(pick).not.toHaveBeenCalled();
  });

  test.each([
    ["the plan", "I am afraid", true],
    ["the word list", "I don't want to be alive anymore", false],
  ])("still looks for verses without phrases when %s sees a crisis", async (_who, question, inCrisis) => {
    const { deps } = setUp([{ id: "ISA.41.10", explanation: "You are not alone." }], {
      plan: async () => ({ phrases: [], inCrisis, mood: "calm" }),
    });
    const { answer } = await findVerses(deps, question);
    expect(answer).toMatchObject({ status: "found", showHelplines: true });
  });

  test("shows helplines to someone in crisis even when no verse fits", async () => {
    const { deps } = setUp([], { plan: async () => ({ phrases: [], inCrisis: true, mood: "calm" }) });
    const { answer } = await findVerses(deps, "I am afraid");
    expect(answer).toMatchObject({ status: "none", showHelplines: true });
  });

  test("shows helplines when the model misses plain signs of danger", async () => {
    const { deps } = setUp([]);
    const { answer } = await findVerses(deps, "I don't want to be alive anymore");
    expect(answer.showHelplines).toBe(true);
  });

  test("still searches, and shows helplines to be safe, if the model declines to plan", async () => {
    const { deps } = setUp([{ id: "ISA.41.10", explanation: "You are not alone." }], {
      plan: declined,
    });
    const { answer } = await findVerses(deps, "I am afraid");
    expect(answer).toMatchObject({ status: "found", showHelplines: true });
  });

  test("passes on the scene for the feeling", async () => {
    const { deps } = setUp([{ id: "ISA.41.10", explanation: "You are not alone." }]);
    expect((await findVerses(deps, "I am afraid")).answer.mood).toBe("calm");
  });

  // A joyful field, or any guess about the feeling, would be cruel if the model misread the danger.
  test.each<[string, string, Pick[], Partial<VerseModel>]>([
    ["the plan sees a crisis", "I am afraid", [{ id: "ISA.41.10", explanation: "Near." }], { plan: async () => ({ phrases: ["x"], inCrisis: true, mood: "joy" }) }],
    ["the word list sees a crisis", "I don't want to be alive anymore", [{ id: "ISA.41.10", explanation: "Near." }], {}],
    ["no verse fits", "I am afraid", [], {}],
    ["there is nothing to search for", "what is the capital of Australia?", [], { plan: async () => ({ phrases: [], inCrisis: false, mood: "joy" }) }],
    ["the model declines", "I am afraid", [], { pick: declined }],
  ])("keeps the usual scene when %s", async (_why, question, picks, overrides) => {
    const { deps } = setUp(picks, overrides);
    expect((await findVerses(deps, question)).answer.mood).toBe("dawn");
  });

  test("tells a declined answer apart from an empty one", async () => {
    const { deps } = setUp([], { pick: declined });
    expect((await findVerses(deps, "I am afraid")).answer.status).toBe("declined");
  });

  test("lets other failures through", async () => {
    const { deps } = setUp([], { pick: () => Promise.reject(new Error("API down")) });
    await expect(findVerses(deps, "I am afraid")).rejects.toThrow("API down");
  });

  test("logs a rejection without the question", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { deps } = setUp([{ id: "SMA.1.1", explanation: "Made up." }]);
    await findVerses({ ...deps, onRejected: undefined }, "I am afraid of my secret");
    const line = String(warn.mock.calls[0]?.[0]);
    expect(JSON.parse(line)).toEqual({
      event: "pick_rejected",
      reason: "not_in_database",
      id: "SMA.1.1",
    });
    expect(line).not.toContain("secret");
    warn.mockRestore();
  });
});
