/**
 * Quick check of the search step alone: for each question, is at least one well-known fitting
 * verse among the candidates? If not, the LLM never gets the chance to pick it.
 */
import { openDatabase } from "../src/lib/db";
import { loadEmbedder } from "../src/lib/embeddings";
import type { Language } from "../src/lib/language";
import { searchVerses } from "../src/lib/search";
import { assertIndexReady } from "../src/lib/vector-index";
import { PHRASES, THEMES } from "./retrieval-cases";

const LIMITS = [20, 40];

interface Case {
  language: Language;
  question: string;
  expected: string[];
}

const cases: Case[] = THEMES.flatMap(({ en, pt, expected }) => [
  { language: "en", question: en, expected },
  { language: "pt", question: pt, expected },
]);

const db = openDatabase();
try {
  const embedder = await loadEmbedder();
  assertIndexReady(db, embedder);

  for (const usePhrases of [false, true]) {
    for (const limit of LIMITS) {
      const missed: string[] = [];
      let fittingVerses = 0;
      let rightLanguage = 0;
      const startedAt = performance.now();

      for (const { language, question, expected } of cases) {
        const phrases = usePhrases ? PHRASES[question] : [];
        const result = await searchVerses(db, embedder, question, { limit, phrases });
        const found = result.candidates.filter(({ id }) => expected.includes(id)).length;
        fittingVerses += found;
        if (found === 0) missed.push(question);
        if (result.language === language) rightLanguage += 1;
      }

      const milliseconds = Math.round((performance.now() - startedAt) / cases.length);
      console.log(`\n${usePhrases ? "Question + phrases" : "Question only"}, top ${limit}`);
      console.log(`  questions with a fitting verse: ${cases.length - missed.length}/${cases.length}`);
      console.log(`  fitting verses found:           ${fittingVerses}`);
      console.log(`  language detected:              ${rightLanguage}/${cases.length}`);
      console.log(`  average time:                   ${milliseconds} ms`);
      if (missed.length > 0) console.log(`  missed: ${missed.join("; ")}`);
    }
  }
} finally {
  db.close();
}
