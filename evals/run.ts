/** Runs every question through the real app code and writes evals/report.md. */
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import { createClaudeModel, DEFAULT_MODEL, type ModelUsage } from "../src/lib/claude";
import { openDatabase } from "../src/lib/db";
import { loadEmbedder } from "../src/lib/embeddings";
import { type Dependencies, findVerses } from "../src/lib/find-verses";
import { assertIndexReady } from "../src/lib/vector-index";
import type { ShownVerse } from "../src/lib/verify";
import { judge } from "./judge";
import { computeMetrics, costInDollars, type Failure, findInvented, type Result } from "./metrics";
import { type Question, QUESTIONS, sampleQuestions } from "./questions";
import { renderReport } from "./report";

const REPORT = "evals/report.md";
const PARALLEL = 4;

const { values } = parseArgs({ options: { limit: { type: "string" } } });
const limit = values.limit === undefined ? QUESTIONS.length : Number(values.limit);
if (!Number.isInteger(limit) || limit < 1) throw new Error("--limit must be a whole number above 0");
const questions = sampleQuestions(limit);

const model = process.env.CLAUDE_MODEL || DEFAULT_MODEL;
const judgeModel = process.env.JUDGE_MODEL || DEFAULT_MODEL;
const client = new Anthropic({ maxRetries: 4 });
const answerUsage: ModelUsage[] = [];
const judgeUsage: ModelUsage[] = [];

await assertModelsAvailable();
const db = openDatabase();
try {
  const embedder = await loadEmbedder();
  assertIndexReady(db, embedder);
  const deps: Dependencies = {
    db,
    embedder,
    model: createClaudeModel({ client, model, onUsage: (usage) => answerUsage.push(usage) }),
    onRejected: () => {},
  };

  const outcomes = await mapInParallel(questions, (question) => evaluate(deps, question));
  const results = outcomes.filter((outcome) => "answer" in outcome);
  const failures = outcomes.filter((outcome) => "error" in outcome);
  const metrics = computeMetrics(results);
  const report = renderReport({
    date: new Date().toISOString().slice(0, 10),
    model,
    judgeModel,
    metrics,
    results,
    failures,
    answerCost: costInDollars(answerUsage),
    judgeCost: costInDollars(judgeUsage),
  });

  console.log(`\n${report}`);
  if (limit < QUESTIONS.length) {
    console.log(`Partial run (${limit} of ${QUESTIONS.length} questions): ${REPORT} was not changed.`);
  } else if (results.length === 0) {
    console.log(`Every question failed: ${REPORT} was not changed.`);
  } else {
    writeFileSync(REPORT, report);
    console.log(`Saved to ${REPORT}`);
  }
  const ungraded = results.some(({ judgeError }) => judgeError !== undefined);
  if (failures.length > 0 || ungraded || metrics.invented.count > 0) process.exitCode = 1;
} finally {
  db.close();
}

/** Asking about a model is free, so a bad key or model name stops the run before any paid call. */
async function assertModelsAvailable(): Promise<void> {
  try {
    await Promise.all([...new Set([model, judgeModel])].map((id) => client.models.retrieve(id)));
  } catch (error) {
    throw new Error(
      `Cannot use the Claude API: ${messageOf(error)}\nCheck ANTHROPIC_API_KEY in .env.local and CLAUDE_MODEL.`,
      { cause: error },
    );
  }
}

async function evaluate(deps: Dependencies, question: Question): Promise<Result | Failure> {
  try {
    const startedAt = performance.now();
    const { answer, trace } = await findVerses(deps, question.text);
    const milliseconds = performance.now() - startedAt;
    const result = { question, answer, trace, invented: findInvented(db, answer.verses), milliseconds };
    return { ...result, ...(await grade(question, answer.verses)) };
  } catch (error) {
    process.stdout.write("x");
    return { question, error: messageOf(error) };
  }
}

/** A grading problem must not hide the answer: invented verses in it still have to count. */
async function grade(question: Question, verses: ShownVerse[]) {
  try {
    const options = {
      client,
      model: judgeModel,
      onUsage: (usage: ModelUsage) => judgeUsage.push(usage),
    };
    const verdicts = await judge(options, question.text, verses);
    process.stdout.write(".");
    return { verdicts };
  } catch (error) {
    process.stdout.write("j");
    return { verdicts: [], judgeError: messageOf(error) };
  }
}

// A declaration and not a const: the questions run before a const down here would exist.
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function mapInParallel<T, R>(items: T[], run: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  const queue = items.entries();
  const worker = async () => {
    for (const [index, item] of queue) results[index] = await run(item);
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  return results;
}
