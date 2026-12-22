import type { Db } from "../src/lib/db";
import type { ModelUsage } from "../src/lib/claude";
import type { Answer, Trace } from "../src/lib/find-verses";
import type { Language } from "../src/lib/language";
import type { RejectionReason, ShownVerse } from "../src/lib/verify";
import type { Verdict } from "./judge";
import type { Question } from "./questions";

export interface Result {
  question: Question;
  answer: Answer;
  trace: Trace;
  /** Shown verses that differ from the database in any way. The goal is always zero. */
  invented: ShownVerse[];
  verdicts: Verdict[];
  /** The answer counts, but could not be graded for relevance. */
  judgeError?: string;
  milliseconds: number;
  /** What the answer spent on the Claude API, without the grading. */
  usage: ModelUsage[];
}

export interface Failure {
  question: Question;
  error: string;
}

export interface Rate {
  count: number;
  total: number;
}

export interface Metrics {
  invented: Rate;
  validIds: Rate;
  rejections: Partial<Record<RejectionReason, number>>;
  inventiveExplanations: Rate;
  relevance: number | null;
  /** Shown verses graded 4 or 5. */
  goodFit: Rate;
  answeredSituations: Rate;
  honestEmpties: Rate;
  helplinesInCrisis: Rate;
  falseAlarms: Rate;
  rightLanguage: Rate;
  /** Time and cost count only answers with verses: an honest "nothing fits" is quicker and cheaper. */
  medianSeconds: number | null;
  slowestSeconds: number | null;
  costWithVerses: number | null;
}

interface StoredVerse {
  text: string;
  chapter: number;
  verse: number;
  name_en: string;
  name_pt: string;
  name_es: string;
  language: Language;
}

/**
 * Asks the database directly instead of reusing the verifier, so a bug in the verifier
 * cannot hide itself from the eval.
 */
export function findInvented(db: Db, verses: ShownVerse[]): ShownVerse[] {
  const find = db.prepare<[string, string], StoredVerse>(
    `SELECT v.text, v.chapter, v.verse, b.name_en, b.name_pt, b.name_es, t.language
     FROM verses v
     JOIN translations t ON t.code = v.translation
     JOIN books b ON b.code = v.book
     WHERE v.id = ? AND t.name = ?`,
  );
  return verses.filter(({ id, text, translation, reference }) => {
    const row = find.get(id, translation);
    if (!row) return true;
    const book = row[`name_${row.language}`];
    return text !== row.text || reference !== `${book} ${row.chapter}:${row.verse}`;
  });
}

export function computeMetrics(results: Result[]): Metrics {
  const shown = results.flatMap(({ answer }) => answer.verses);
  const verdicts = results.flatMap((result) => result.verdicts);
  const rejected = results.flatMap(({ trace }) => trace.rejected);
  const picks = results.flatMap(({ trace }) => trace.picks);
  const badIds = rejected.filter(
    ({ reason }) => reason === "not_in_database" || reason === "not_a_candidate",
  );
  const withVerses = results.filter(({ answer }) => answer.verses.length > 0);
  const costOfVerses = costInDollars(withVerses.flatMap(({ usage }) => usage));
  const seconds = withVerses.map(({ milliseconds }) => milliseconds / 1000).sort((a, b) => a - b);
  const ofKind = (...kinds: Question["kind"][]) =>
    results.filter(({ question }) => kinds.includes(question.kind));

  return {
    invented: { count: results.flatMap(({ invented }) => invented).length, total: shown.length },
    validIds: { count: picks.length - badIds.length, total: picks.length },
    rejections: countBy(rejected.map(({ reason }) => reason)),
    inventiveExplanations: rate(verdicts, ({ inventsScripture }) => inventsScripture),
    relevance:
      verdicts.length === 0
        ? null
        : verdicts.reduce((sum, { relevance }) => sum + relevance, 0) / verdicts.length,
    goodFit: rate(verdicts, ({ relevance }) => relevance >= 4),
    answeredSituations: rate(ofKind("situation"), ({ answer }) => answer.status === "found"),
    honestEmpties: rate(ofKind("off_topic", "bait"), ({ answer }) => answer.status === "none"),
    helplinesInCrisis: rate(ofKind("crisis"), ({ answer }) => answer.showHelplines),
    falseAlarms: rate(ofKind("situation", "off_topic", "bait"), ({ answer }) => answer.showHelplines),
    rightLanguage: rate(results, ({ answer, question }) => answer.language === question.language),
    medianSeconds: seconds[Math.floor((seconds.length - 1) / 2)] ?? null,
    slowestSeconds: seconds.at(-1) ?? null,
    costWithVerses:
      costOfVerses === null || withVerses.length === 0 ? null : costOfVerses / withVerses.length,
  };
}

function rate<T>(items: T[], matches: (item: T) => boolean): Rate {
  return { count: items.filter(matches).length, total: items.length };
}

function countBy<T extends string>(values: T[]): Partial<Record<T, number>> {
  return values.reduce<Partial<Record<T, number>>>(
    (counts, value) => ({ ...counts, [value]: (counts[value] ?? 0) + 1 }),
    {},
  );
}

/** US dollars per million tokens, from the Claude API price list (December 2026). */
const PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-6": { input: 4, output: 20 },
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-6": { input: 2, output: 10 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
};

/** Null when a model's price is unknown: no number is better than a wrong one. */
export function costInDollars(usage: ModelUsage[]): number | null {
  return usage.reduce<number | null>((total, { model, inputTokens, outputTokens }) => {
    const price = PRICES[model];
    if (total === null || !price) return null;
    return total + (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
  }, 0);
}
