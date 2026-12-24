/**
 * Asks Claude the examples on the page once and saves its picks in src/lib/ready-answers.json.
 * Costs less than one cent. Run it again after changing an example or the database.
 */
import { writeFileSync } from "node:fs";
import { costInDollars } from "../evals/metrics";
import { createClaudeModel, type ModelUsage } from "../src/lib/claude";
import { openDatabase } from "../src/lib/db";
import { loadEmbedder } from "../src/lib/embeddings";
import { findVerses } from "../src/lib/find-verses";
import type { SavedAnswer } from "../src/lib/ready-answers";
import { SITE_LANGUAGES, SITE_TEXT } from "../src/lib/site-text";
import { assertIndexReady } from "../src/lib/vector-index";

const FILE = new URL("../src/lib/ready-answers.json", import.meta.url);
const MIN_VERSES = 3;

const db = openDatabase();
const usage: ModelUsage[] = [];
try {
  const embedder = await loadEmbedder();
  assertIndexReady(db, embedder);
  const model = createClaudeModel({ onUsage: (spent) => usage.push(spent) });
  const saved: SavedAnswer[] = [];
  for (const language of SITE_LANGUAGES) {
    for (const question of SITE_TEXT[language].examples) {
      const { answer } = await findVerses({ db, embedder, model }, question, language);
      if (answer.verses.length < MIN_VERSES || answer.showHelplines || answer.language !== language) {
        console.error(`\nNot saved, choose another example: ${question}`);
        process.exitCode = 1;
        continue;
      }
      const picks = answer.verses.map(({ id, explanation }) => ({ id, explanation }));
      saved.push({ question, language, mood: answer.mood, picks });
      console.log(`\n${question}`);
      for (const { reference, text, explanation } of answer.verses) console.log(`  ${reference}: ${text}\n    > ${explanation}`);
    }
  }
  // One bad answer keeps the whole old file, so no example loses its answer.
  if (!process.exitCode) writeFileSync(FILE, `${JSON.stringify(saved, null, 2)}\n`);
} finally {
  console.log(`\nCost: $${costInDollars(usage)?.toFixed(4) ?? "unknown"} in ${usage.length} calls`);
  db.close();
}
