import type { Db } from "./db";
import type { Embedder } from "./embeddings";
import { detectLanguage, type Language, LANGUAGES } from "./language";
import { MAX_QUESTION_LENGTH } from "./limits";

// Going from 20 to 40 found a fitting verse for 17 of 18 test questions instead of 14.
const DEFAULT_LIMIT = 40;
const MAX_LIMIT = 100;

export interface Candidate {
  /** Language-independent reference, e.g. "JHN.3.16". */
  id: string;
  translation: string;
  /** Human-readable reference, e.g. "John 3:16" or "João 3:16". */
  reference: string;
  text: string;
  /** Cosine distance to the question; lower is closer. */
  distance: number;
}

export interface SearchResult {
  language: Language;
  candidates: Candidate[];
}

interface SearchOptions {
  limit?: number;
  /** Extra wordings of what would help, e.g. "God provides". Used only to find verses. */
  phrases?: string[];
  language?: Language;
}

/**
 * Step 1 of the anti-invention rule: retrieval.
 *
 * Everything the user can ever see starts here. Each candidate is a row read from the
 * `verses` table, which only the ingestion script writes, straight from the published
 * translations. The embedding model used here turns text into numbers and cannot produce
 * text, so it can rank verses badly but cannot make one up.
 *
 * `phrases` may be written by an LLM, and that is safe for the same reason: they are turned
 * into numbers, compared with stored verses and dropped. They can change which rows are
 * found, never what a row says, and they do not appear in the result.
 *
 * The list returned is also the closed set that later steps are held to. The LLM may only
 * pick from these IDs, and the verifier rejects any ID that is not in this list.
 */
export async function searchVerses(
  db: Db,
  embedder: Embedder,
  query: string,
  { limit = DEFAULT_LIMIT, phrases = [], language }: SearchOptions = {},
): Promise<SearchResult> {
  const texts = [query, ...phrases].map((text) => text.trim());
  if (texts.some((text) => text.length === 0 || text.length > MAX_QUESTION_LENGTH)) {
    throw new RangeError(`Each search text must have between 1 and ${MAX_QUESTION_LENGTH} characters`);
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new RangeError(`limit must be an integer between 1 and ${MAX_LIMIT}`);
  }
  if (language !== undefined && !LANGUAGES.includes(language)) {
    throw new RangeError(`language must be one of: ${LANGUAGES.join(", ")}`);
  }

  const vectors = await embedder.embed(texts);
  const chosen = language ?? detectLanguage(query);
  return { language: chosen, candidates: nearestToAny(db, vectors, chosen, limit) };
}

/** Ranks each verse by its best match. One strong match beats several lukewarm ones. */
function nearestToAny(db: Db, vectors: Float32Array[], language: Language, limit: number): Candidate[] {
  const hits = vectors
    .flatMap((vector) => nearest(db, vector, language, limit))
    .sort((a, b) => a.distance - b.distance);
  const bestById = new Map<string, Candidate>();
  for (const hit of hits) {
    if (!bestById.has(hit.id)) bestById.set(hit.id, hit);
  }
  return [...bestById.values()].slice(0, limit);
}

function nearest(db: Db, vector: Float32Array, language: Language, limit: number): Candidate[] {
  const bookName = language === "pt" ? "name_pt" : "name_en";
  return db
    .prepare<[Float32Array, number, Language], Candidate>(
      `WITH hits AS (
         SELECT row_id, distance FROM verse_vectors
         WHERE embedding MATCH ? AND k = ? AND language = ?
       )
       SELECT v.id, v.translation, v.text, hits.distance,
              b.${bookName} || ' ' || v.chapter || ':' || v.verse AS reference
       FROM hits
       JOIN verses v ON v.row_id = hits.row_id
       JOIN books b ON b.code = v.book
       ORDER BY hits.distance`,
    )
    .all(vector, limit, language);
}
