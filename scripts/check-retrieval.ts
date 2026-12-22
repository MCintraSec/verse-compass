/**
 * Quick check of the search step alone: for each question, are well-known fitting verses among
 * the candidates? If not, the LLM never gets the chance to pick them.
 */
import { openDatabase } from "../src/lib/db";
import { loadEmbedder } from "../src/lib/embeddings";
import { searchVerses } from "../src/lib/search";
import { assertIndexReady } from "../src/lib/vector-index";
import { type Case, EXTRA_PHRASES, PHRASES, SITUATIONS, SPANISH, THEMES } from "./retrieval-cases";

const LIMITS = [20, 30, 40];
const GOOD_CHOICE = 3;

const themes: Case[] = THEMES.flatMap(({ en, pt, expected }) => [
  { language: "en" as const, question: en, expected, phrases: PHRASES[en] ?? [] },
  { language: "pt" as const, question: pt, expected, phrases: PHRASES[pt] ?? [] },
]);
const withoutPhrases = (cases: Case[]): Case[] => cases.map((item) => ({ ...item, phrases: [] }));

const withExtraPhrases = (cases: Case[]): Case[] =>
  cases.map((item) => ({ ...item, phrases: [...item.phrases, ...(EXTRA_PHRASES[item.question] ?? [])] }));

const RUNS: [string, Case[]][] = [
  ["Themes, question only", withoutPhrases(themes)],
  ["Themes, question + 4 phrases", themes],
  ["Themes, question + 6 phrases", withExtraPhrases(themes)],
  ["Situations, question only", withoutPhrases(SITUATIONS)],
  ["Situations, question + 6 phrases", SITUATIONS],
  ["Spanish themes, question only", withoutPhrases(SPANISH)],
  ["Spanish themes, question + 6 phrases", SPANISH],
];

const db = openDatabase();
try {
  const embedder = await loadEmbedder();
  assertIndexReady(db, embedder);

  for (const [name, cases] of RUNS) {
    console.log(`\n${name} (${cases.length} questions)`);
    for (const limit of LIMITS) {
      const found: number[] = [];
      let rightLanguage = 0;
      for (const { language, question, expected, phrases } of cases) {
        const result = await searchVerses(db, embedder, question, { limit, phrases });
        found.push(result.candidates.filter(({ id }) => expected.includes(id)).length);
        if (result.language === language) rightLanguage += 1;
      }

      const questionsWith = (count: number) => found.filter((value) => value >= count).length;
      const missed = cases.filter((_, i) => found[i] === 0).map(({ question }) => question);
      console.log(
        `  top ${limit}: ${questionsWith(1)} with a fitting verse, ${questionsWith(GOOD_CHOICE)} with ${GOOD_CHOICE} or more, ` +
          `${found.reduce((sum, value) => sum + value, 0)} fitting verses, language right in ${rightLanguage}`,
      );
      if (missed.length > 0) console.log(`    missed: ${missed.join("; ")}`);
    }
  }
} finally {
  db.close();
}
