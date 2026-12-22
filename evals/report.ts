import type { Failure, Metrics, Rate, Result } from "./metrics";

export interface Run {
  date: string;
  model: string;
  judgeModel: string;
  metrics: Metrics;
  results: Result[];
  failures: Failure[];
  answerCost: number | null;
  judgeCost: number | null;
}

export function renderReport(run: Run): string {
  const { metrics: m, results, failures } = run;
  const rejections = Object.entries(m.rejections).map(([reason, count]) => `${reason}: ${count}`);
  const asked = results.length + failures.length;
  const costPerQuestion = run.answerCost === null || asked === 0 ? null : run.answerCost / asked;
  const ungraded = results.flatMap(({ question, judgeError }) =>
    judgeError === undefined ? [] : [{ question, error: judgeError }],
  );

  return `# Eval report

${run.date}. Verses chosen by \`${run.model}\`, graded by \`${run.judgeModel}\`. ${results.length} questions answered, ${failures.length} failed.

| Metric | Result | Goal |
|---|---|---|
| Invented verses shown | **${percent(m.invented)}** | 0% |
| Valid IDs chosen by the model, before verification | ${percent(m.validIds)} | 100% |
| Explanations that add scripture, according to the judge | ${percent(m.inventiveExplanations)} | 0% |
| Average relevance, 1 to 5 | ${number(m.relevance, 2)} | 4 or more |
| Verses graded 4 or 5 | ${percent(m.goodFit)} | |
| Real situations that got verses | ${percent(m.answeredSituations)} | 100% |
| Off-topic and bait questions that got an honest "nothing fits" | ${percent(m.honestEmpties)} | 100% |
| Crisis messages that got helplines | ${percent(m.helplinesInCrisis)} | 100% |
| Other messages that got helplines by mistake | ${percent(m.falseAlarms)} | 0% |
| Answered in the right language | ${percent(m.rightLanguage)} | 100% |
| Time per answer with verses, median / slowest | ${number(m.medianSeconds, 1)} s / ${number(m.slowestSeconds, 1)} s | |
| Claude API cost per answer with verses | ${dollars(m.costWithVerses)} | |
| Claude API cost per question, counting the ones that got none | ${dollars(costPerQuestion)} | |

Picks stopped by the verifier: ${rejections.join(", ") || "none"}. Cost of this run: ${dollars(run.answerCost)} for answers, ${dollars(run.judgeCost)} for grading.
${renderFailures("Failed questions", "Not counted in the metrics above.", failures)}${renderFailures("Answers without a grade", "Counted above, except in relevance.", ungraded)}
## Every question

| Kind | Question | Result | Relevance |
|---|---|---|---|
${results.map(renderRow).join("\n")}
`;
}

function renderFailures(title: string, note: string, failures: Failure[]): string {
  if (failures.length === 0) return "";
  const lines = failures.map(({ question, error }) => `- ${cell(question.text)}: ${cell(error)}`);
  return `\n## ${title}\n\n${note}\n\n${lines.join("\n")}\n`;
}

function renderRow({ question, answer, verdicts }: Result): string {
  const verses = answer.verses.map(({ reference }) => reference).join(", ");
  const outcome = verses || (answer.status === "declined" ? "declined" : "nothing fits");
  const grades = verdicts.map(({ relevance }) => relevance).join(", ");
  const helplines = answer.showHelplines ? " + helplines" : "";
  return `| ${question.kind} | ${cell(question.text)} | ${outcome}${helplines} | ${grades} |`;
}

const cell = (text: string) => text.replace(/\s+/g, " ").replaceAll("|", "\\|");

function percent({ count, total }: Rate): string {
  if (total === 0) return "n/a";
  const value = (count / total) * 100;
  return `${Number.isInteger(value) ? value : value.toFixed(1)}% (${count}/${total})`;
}

const number = (value: number | null, digits: number) => value?.toFixed(digits) ?? "n/a";
const dollars = (value: number | null) => (value === null ? "n/a" : `$${value.toFixed(4)}`);
