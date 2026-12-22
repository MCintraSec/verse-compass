import type { Db } from "./db";
import type { Candidate } from "./search";
import type { Pick } from "./verse-model";

export const MAX_VERSES = 5;
const MAX_EXPLANATION_LENGTH = 400;

export interface ShownVerse {
  id: string;
  reference: string;
  text: string;
  /** Full name of the translation, e.g. "World English Bible". */
  translation: string;
  /** The only words on the card written by the LLM. */
  explanation: string;
}

export type RejectionReason =
  | "not_in_database"
  | "not_a_candidate"
  | "duplicate"
  | "bad_explanation"
  | "explanation_cites_scripture";

export interface Rejection {
  id: string;
  reason: RejectionReason;
}

export interface Verification {
  verses: ShownVerse[];
  rejected: Rejection[];
}

/**
 * Step 3 of the anti-invention rule: verification.
 *
 * The prompt asks the LLM to choose only from the candidates, but a prompt is a request, not
 * a guarantee. This function is the guarantee. It is plain code, it treats every pick as
 * untrusted, and nothing reaches the screen without passing through it:
 *
 * 1. The ID must exist in the database. A made-up verse has no row, so it stops here.
 * 2. The ID must be one of the candidates. A real verse the model remembered on its own is
 *    also refused, because the model was never shown its text and may be misremembering it.
 * 3. The reference and the text are read from the database again, by ID. `Pick` has no field
 *    for verse text, so there is nowhere for the model to put words of its own.
 * 4. The explanation is the one thing the model writes, so it is the one place left where
 *    scripture could be invented ("as Jesus said, '...'"). See `citesScripture`.
 *
 * A pick that fails is dropped, never repaired: guessing what the model meant would put us
 * back to trusting it. If nothing survives, the person is told that nothing fits.
 */
export function verifyPicks(db: Db, candidates: Candidate[], picks: Pick[]): Verification {
  const translation = candidates[0]?.translation;
  const candidateIds = new Set(candidates.map(({ id }) => id));
  const accepted = new Set<string>();
  const bookReference = bookReferencePattern(db);

  const checked = picks.map(({ id, explanation }): ShownVerse | Rejection => {
    const stored = translation === undefined ? undefined : readVerse(db, id, translation);
    if (!stored) return { id, reason: "not_in_database" };
    if (!candidateIds.has(id)) return { id, reason: "not_a_candidate" };
    if (accepted.has(id)) return { id, reason: "duplicate" };

    const sentence = explanation.trim();
    if (sentence.length === 0 || sentence.length > MAX_EXPLANATION_LENGTH) {
      return { id, reason: "bad_explanation" };
    }
    if (bookReference.test(sentence) || citesScripture(sentence, stored.text)) {
      return { id, reason: "explanation_cites_scripture" };
    }

    accepted.add(id);
    return { ...stored, explanation: sentence };
  });

  return {
    verses: checked.filter((item) => "text" in item).slice(0, MAX_VERSES),
    rejected: checked.filter((item) => "reason" in item),
  };
}

function readVerse(db: Db, id: string, translation: string) {
  return db
    .prepare<[string, string], Omit<ShownVerse, "explanation">>(
      `SELECT v.id, v.text, t.name AS translation,
              CASE t.language WHEN 'pt' THEN b.name_pt WHEN 'es' THEN b.name_es ELSE b.name_en END
                || ' ' || v.chapter || ':' || v.verse AS reference
       FROM verses v
       JOIN books b ON b.code = v.book
       JOIN translations t ON t.code = v.translation
       WHERE v.id = ? AND v.translation = ?`,
    )
    .get(id, translation);
}

/**
 * Matches "Psalm 23", "João 3.16", "chapter 4" or "verse 6", using the book names in the
 * database. Other names stay capitalized only: "mark 3 things" is not a citation.
 */
function bookReferencePattern(db: Db): RegExp {
  const names = db
    .prepare<[], string>("SELECT name_en FROM books UNION SELECT name_pt FROM books UNION SELECT name_es FROM books")
    .pluck()
    .all();
  const books = [...names, "psalm", "salmo", "Cantares", "[Cc]hapter", "[Cc]apítulo", "[Vv]erse", "[Vv]ersículo"].join("|");
  return new RegExp(`(?<!\\p{L})(?:${books})s?\\s+\\d`, "u");
}

const CHAPTER_AND_VERSE = /\d+\s*:\s*\d+/;
const DOUBLE_QUOTED = /["“”„«]([^"“”„«»]+)["“”»]/g;
// A single quote between letters is an apostrophe, so these must sit at the edge of a word.
const SINGLE_QUOTED = /(?<![\p{L}\p{N}])['‘‹](.+?)['’›](?![\p{L}\p{N}])/gu;
const LEFTOVER_QUOTE = /["“”„«»]/;

/**
 * True if an explanation points to another verse or puts words in quotation marks that are
 * not in the verse it explains. Quoting the verse itself is fine.
 *
 * It catches what looks like a citation. It cannot catch a loose paraphrase with no quotation
 * marks or reference, which is why the site labels explanations as written by AI and sets them apart.
 */
function citesScripture(explanation: string, verseText: string): boolean {
  if (CHAPTER_AND_VERSE.test(explanation)) return true;
  if (LEFTOVER_QUOTE.test(explanation.replace(DOUBLE_QUOTED, ""))) return true;

  const verse = ` ${normalize(verseText)} `;
  return [...explanation.matchAll(DOUBLE_QUOTED), ...explanation.matchAll(SINGLE_QUOTED)].some(
    ([, quoted = ""]) => !verse.includes(` ${normalize(quoted)} `),
  );
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
