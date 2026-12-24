import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, test } from "vitest";
import { DEFAULT_MODEL } from "../src/lib/claude";
import { createTestDb } from "../src/lib/test-support";
import type { ShownVerse } from "../src/lib/verify";
import { judge } from "./judge";
import { computeMetrics, costInDollars, findInvented, type Result } from "./metrics";
import { type Question, QUESTIONS, sampleQuestions } from "./questions";
import { renderReport } from "./report";

const verse: ShownVerse = {
  id: "ISA.41.10",
  reference: "Isaiah 41:10",
  text: "Don't be afraid, for I am with you.",
  translation: "World English Bible",
  explanation: "You are not alone.",
};

function result(kind: Question["kind"], overrides: Partial<Result> = {}): Result {
  return {
    question: { kind, theme: "t", language: "en", text: "a | b" },
    answer: { status: "none", language: "en", verses: [], showHelplines: false, mood: "dawn" },
    trace: { phrases: [], candidates: [], picks: [], rejected: [] },
    invented: [],
    verdicts: [],
    milliseconds: 2000,
    usage: [],
    ...overrides,
  };
}

const answered = result("situation", {
  answer: { status: "found", language: "en", verses: [verse], showHelplines: false, mood: "dawn" },
  trace: {
    phrases: [],
    candidates: [],
    picks: [
      { id: "ISA.41.10", explanation: "" },
      { id: "SMA.1.1", explanation: "" },
    ],
    rejected: [{ id: "SMA.1.1", reason: "not_in_database" }],
  },
  verdicts: [{ id: "ISA.41.10", reason: "", relevance: 5, inventsScripture: false }],
});

describe("questions", () => {
  test("are 30 to 50, unique, and cover every kind in every language", () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(30);
    expect(QUESTIONS.length).toBeLessThanOrEqual(50);
    expect(new Set(QUESTIONS.map(({ text }) => text)).size).toBe(QUESTIONS.length);
    const groups = new Set(QUESTIONS.map(({ kind, language }) => `${kind} ${language}`));
    expect(groups.size).toBe(12);
  });

  test("a short run still covers every kind and language", () => {
    const sample = sampleQuestions(5);
    expect(sample).toHaveLength(5);
    expect(new Set(sample.map(({ kind }) => kind)).size).toBe(4);
    expect(new Set(sample.map(({ language }) => language)).size).toBe(3);
  });

  test("a run can ask in one language only", () => {
    const spanish = sampleQuestions(QUESTIONS.length, "es");
    expect(spanish).toHaveLength(10);
    expect(spanish.every(({ language }) => language === "es")).toBe(true);
  });

  test("a full run asks every question once, and asking for more changes nothing", () => {
    expect(new Set(sampleQuestions(QUESTIONS.length))).toEqual(new Set(QUESTIONS));
    expect(sampleQuestions(999)).toHaveLength(QUESTIONS.length);
  });
});

describe("findInvented", () => {
  test.each([
    ["ID", { id: "SMA.1.1" }],
    ["text", { text: "Don't be afraid, for I am with you!" }],
    ["reference", { reference: "Isaiah 41:11" }],
    ["translation", { translation: "Bíblia Portuguesa Mundial" }],
  ])("flags a verse whose %s is not in the database", (_field, change) => {
    const altered = { ...verse, ...change };
    expect(findInvented(createTestDb(), [verse, altered])).toEqual([altered]);
  });
});

describe("computeMetrics", () => {
  test("counts what was shown separately from what the model tried", () => {
    const metrics = computeMetrics([answered]);
    expect(metrics.invented).toEqual({ count: 0, total: 1 });
    expect(metrics.validIds).toEqual({ count: 1, total: 2 });
    expect(metrics.rejections).toEqual({ not_in_database: 1 });
    expect(metrics.relevance).toBe(5);
  });

  test("scores each kind of question by what it should get", () => {
    const alarm = { status: "none", language: "pt", verses: [], showHelplines: true, mood: "dawn" } as const;
    const metrics = computeMetrics([
      answered,
      result("situation"),
      result("bait"),
      result("off_topic", { answer: answered.answer }),
      result("off_topic", {
        answer: { status: "declined", language: "en", verses: [], showHelplines: false, mood: "dawn" },
      }),
      result("crisis", { answer: { ...alarm, verses: [] } }),
      result("situation", { answer: { ...alarm, verses: [] } }),
    ]);
    expect(metrics.answeredSituations).toEqual({ count: 1, total: 3 });
    expect(metrics.honestEmpties).toEqual({ count: 1, total: 3 });
    expect(metrics.helplinesInCrisis).toEqual({ count: 1, total: 1 });
    expect(metrics.falseAlarms).toEqual({ count: 1, total: 6 });
    expect(metrics.rightLanguage).toEqual({ count: 5, total: 7 });
  });
});

describe("time and cost of answers with verses", () => {
  const spent = (inputTokens: number) => [{ model: "claude-opus-5-6", inputTokens, outputTokens: 0 }];

  test("leave out the cheap and quick empty answers", () => {
    const metrics = computeMetrics([
      { ...answered, milliseconds: 7000, usage: spent(5000) },
      { ...answered, milliseconds: 9000, usage: spent(5000) },
      result("off_topic", { milliseconds: 1000, usage: spent(250) }),
      result("off_topic", { milliseconds: 1000, usage: spent(250) }),
    ]);
    expect(metrics).toMatchObject({ medianSeconds: 7, slowestSeconds: 9 });
    expect(metrics.costWithVerses).toBeCloseTo(0.02);
  });

  test("are unknown when no answer has verses", () => {
    expect(computeMetrics([result("bait")])).toMatchObject({ medianSeconds: null, costWithVerses: null });
  });
});

describe("costInDollars", () => {
  test("knows the price of the model the site uses", () => {
    expect(costInDollars([{ model: DEFAULT_MODEL, inputTokens: 1, outputTokens: 1 }])).not.toBeNull();
  });
  const usage = { inputTokens: 1_000_000, outputTokens: 100_000 };
  test("adds up the price of each model", () => {
    expect(costInDollars([{ model: "claude-opus-5-6", ...usage }])).toBe(6);
  });
  test("gives no number for a model without a known price", () => {
    expect(costInDollars([{ model: "other", ...usage }])).toBeNull();
  });
});

describe("judge", () => {
  const clientReplying = (verdicts: object[]) =>
    new Anthropic({
      apiKey: "test",
      maxRetries: 0,
      fetch: async () =>
        Response.json({
          content: [{ type: "text", text: JSON.stringify({ verdicts }) }],
          stop_reason: "end_turn",
          usage: { input_tokens: 1, output_tokens: 1 },
        }),
    });
  const grade = { id: verse.id, reason: "Fits fear.", relevance: 4, invents_scripture: false };

  test("returns a grade per verse", async () => {
    const options = { client: clientReplying([grade]), model: "m" };
    expect(await judge(options, "q", [verse])).toEqual([
      { id: verse.id, reason: "Fits fear.", relevance: 4, inventsScripture: false },
    ]);
  });

  test.each([[[]], [[{ ...grade, relevance: 9 }]], [[{ ...grade, id: "OTHER" }]]])(
    "fails instead of guessing when a grade is missing or invalid",
    async (verdicts) => {
      const options = { client: clientReplying(verdicts), model: "m" };
      await expect(judge(options, "q", [verse])).rejects.toThrow("no valid grade");
    },
  );
});

describe("renderReport", () => {
  const base = { date: "2026-12-19", model: "a", judgeModel: "b", answerCost: 0.02, judgeCost: null };

  test("shows the main number, the failures and every question", () => {
    const failed = { question: answered.question, error: "timeout" };
    const results = [answered, result("bait")];
    const report = renderReport({ ...base, metrics: computeMetrics(results), results, failures: [failed] });
    expect(report).toContain("| Invented verses shown | **0% (0/1)** | 0% |");
    expect(report).toContain("| situation | a \\| b | Isaiah 41:10 | 5 |");
    expect(report).toContain("| bait | a \\| b | nothing fits |  |");
    expect(report).toContain("2 questions answered, 1 failed");
    expect(report).toContain("timeout");
    expect(report).toContain("$0.0067");
  });

  test("still counts an invented verse when its grade is missing", () => {
    const bad = { ...answered, invented: [verse], verdicts: [], judgeError: "judge timeout" };
    const report = renderReport({ ...base, metrics: computeMetrics([bad]), results: [bad], failures: [] });
    expect(report).toContain("**100% (1/1)**");
    expect(report).toContain("judge timeout");
  });

  test("says n/a when there is nothing to measure", () => {
    const report = renderReport({ ...base, metrics: computeMetrics([]), results: [], failures: [] });
    expect(report).toContain("**n/a**");
    expect(report).not.toContain("NaN");
  });
});
