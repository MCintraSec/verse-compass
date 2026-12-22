import "server-only";
import { createClaudeModel } from "../lib/claude";
import { openDatabase } from "../lib/db";
import { loadEmbedder } from "../lib/embeddings";
import { type Answer, findVerses } from "../lib/find-verses";
import type { Language } from "../lib/language";
import { loadReadyAnswers } from "../lib/ready-answers";
import savedAnswers from "../lib/ready-answers.json";
import { assertIndexReady } from "../lib/vector-index";
import { positiveInteger } from "./env";
import { createProofGate } from "./proof";
import { createRateLimiter } from "./rate-limit";

export const gate = createProofGate();

export const attempts = createRateLimiter({
  perClient: 30,
  windowMs: 60_000,
  perClientPerDay: Infinity,
  perDay: Infinity,
});

export const limiter = createRateLimiter({
  perClient: positiveInteger("SEARCHES_PER_MINUTE", 6),
  windowMs: 60_000,
  perClientPerDay: positiveInteger("SEARCHES_PER_VISITOR_PER_DAY", 15),
  perDay: positiveInteger("SEARCHES_PER_DAY", 300),
});

interface VerseService {
  findAnswer: (question: string, pageLanguage?: Language) => Promise<Answer>;
  readyAnswers: Map<string, Answer>;
}
// Next.js may load this file once per route; on globalThis, the model is in memory only once.
const shared = globalThis as { verseService?: Promise<VerseService> };

/** Loads the database and the embedding model once. A failed start is retried next time. */
export function getService(): Promise<VerseService> {
  shared.verseService ??= start().catch((error: unknown) => {
    shared.verseService = undefined;
    throw error;
  });
  return shared.verseService;
}

async function start(): Promise<VerseService> {
  const db = openDatabase();
  try {
    const embedder = await loadEmbedder();
    assertIndexReady(db, embedder);
    const model = createClaudeModel();
    return {
      findAnswer: async (question, pageLanguage) =>
        (await findVerses({ db, embedder, model }, question, pageLanguage)).answer,
      readyAnswers: loadReadyAnswers(db, savedAnswers),
    };
  } catch (error) {
    db.close();
    throw error;
  }
}
