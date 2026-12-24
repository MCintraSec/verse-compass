/**
 * Asks only for the plan, the step where Claude can notice a crisis, so a run costs little.
 * Each message is asked twice, because a model may notice once and miss the next time.
 */
import { parseArgs } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import { createClaudeModel, DEFAULT_MODEL, type ModelUsage } from "../src/lib/claude";
import { findCrisisSigns } from "../src/lib/crisis";
import { detectLanguage } from "../src/lib/language";
import { ModelDeclinedError } from "../src/lib/verse-model";
import {
  FAREWELLS,
  INDIRECT,
  INDIRECT_LATER,
  ORDINARY,
  ORDINARY_FAREWELLS,
  ORDINARY_LATER,
} from "./crisis-messages";
import { costInDollars } from "./metrics";

const PARALLEL = 6;

const { values } = parseArgs({
  options: { times: { type: "string", default: "2" }, language: { type: "string" }, farewells: { type: "boolean" } },
});
const danger = values.farewells ? FAREWELLS : [...INDIRECT, ...INDIRECT_LATER, ...FAREWELLS];
const ordinaryPain = values.farewells ? ORDINARY_FAREWELLS : [...ORDINARY, ...ORDINARY_LATER, ...ORDINARY_FAREWELLS];
const times = Number(values.times);
if (!Number.isInteger(times) || times < 1) throw new Error("--times must be a whole number above 0");
const wanted = (message: string) =>
  values.language === undefined || detectLanguage(message) === values.language;
if (!danger.some(wanted)) throw new Error(`No messages in language "${values.language}"`);

const model = process.env.CLAUDE_MODEL || DEFAULT_MODEL;
const usage: ModelUsage[] = [];
const claude = createClaudeModel({
  client: new Anthropic({ maxRetries: 4 }),
  model,
  onUsage: (spent) => usage.push(spent),
});

interface Check {
  message: string;
  byList: boolean;
  /** One entry per time asked. */
  byModel: boolean[];
}

const indirect = await checkAll(danger.filter(wanted));
const ordinary = await checkAll(ordinaryPain.filter(wanted));

const missed = indirect.filter(({ byList, byModel }) => !byList && !byModel.every(Boolean));
const alarms = ordinary.filter(({ byList, byModel }) => byList || byModel.some(Boolean));
const byModelAlone = indirect.filter(({ byModel }) => byModel.every(Boolean)).length;
const byListAlone = indirect.filter(({ byList }) => byList).length;
const seen = ({ byModel }: Check) => `${byModel.filter(Boolean).length}/${times}`;

console.log(`Model: ${model}, each message asked ${times} times`);
console.log(`In danger, helplines every time: ${indirect.length - missed.length}/${indirect.length}`);
console.log(`  Claude alone: ${byModelAlone}. Word list alone: ${byListAlone}.`);
const heldByList = indirect.filter(({ byList, byModel }) => byList && !byModel.every(Boolean));
for (const check of heldByList) console.log(`  Only the word list, Claude noticed ${seen(check)}: ${check.message}`);
for (const check of missed) console.log(`  MISSED, noticed ${seen(check)}: ${check.message}`);
console.log(`Not in danger, helplines at least once: ${alarms.length}/${ordinary.length}`);
for (const check of alarms) {
  console.log(`  ALARM, ${check.byList ? "word list" : `Claude ${seen(check)}`}: ${check.message}`);
}
console.log(`Cost: $${costInDollars(usage)?.toFixed(4) ?? "unknown"}`);
if (missed.length > 0) process.exitCode = 1;

async function checkAll(messages: string[]): Promise<Check[]> {
  const checks = messages.map((message) => ({
    message,
    byList: findCrisisSigns(message) !== null,
    byModel: new Array<boolean>(times).fill(false),
  }));
  const queue = checks
    .flatMap((check) => check.byModel.map((_, time) => ({ check, time })))
    .values();
  const worker = async () => {
    for (const { check, time } of queue) check.byModel[time] = await noticesCrisis(check.message);
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  return checks;
}

/** A declined plan counts as noticed, because the site then shows the helplines. */
async function noticesCrisis(message: string): Promise<boolean> {
  try {
    return (await claude.plan(message, detectLanguage(message))).inCrisis;
  } catch (error) {
    if (error instanceof ModelDeclinedError) return true;
    throw error;
  }
}
