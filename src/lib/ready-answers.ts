import type { Db } from "./db";
import type { Answer } from "./find-verses";
import { type Language, LANGUAGES } from "./language";
import { isMood } from "./mood";
import type { Candidate } from "./search";
import { verifyPicks } from "./verify";
import type { Pick } from "./verse-model";

/** What `npm run save:examples` keeps of an answer: the picks, never the text of a verse. */
export interface SavedAnswer {
  question: string;
  language: string;
  mood: string;
  picks: Pick[];
}

/**
 * Answers to the examples on the page, chosen by the same model ahead of time. They cost
 * nothing and still work when the day's searches are used up.
 *
 * The saved picks get no more trust than live ones: the text comes from the database and they
 * pass through `verifyPicks`. An answer left with no verse is dropped and searched for live.
 */
export function loadReadyAnswers(db: Db, saved: SavedAnswer[]): Map<string, Answer> {
  const entries = saved.flatMap(({ question, language: name, mood: saved, picks }): [string, Answer][] => {
    const language = LANGUAGES.find((known) => known === name);
    if (!language) return [];
    const { verses } = verifyPicks(db, readCandidates(db, picks, language), picks);
    const mood = isMood(saved) ? saved : "dawn";
    return verses.length > 0 ? [[question, { status: "found", language, verses, showHelplines: false, mood }]] : [];
  });
  return new Map(entries);
}

function readCandidates(db: Db, picks: Pick[], language: Language): Candidate[] {
  const read = db.prepare<[string, Language], Candidate>(
    `SELECT v.id, v.translation, v.text, '' AS reference, 0 AS distance
     FROM verses v JOIN translations t ON t.code = v.translation
     WHERE v.id = ? AND t.language = ?`,
  );
  return picks.flatMap(({ id }) => read.get(id, language) ?? []);
}
