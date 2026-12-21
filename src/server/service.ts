import "server-only";
import { createClaudeModel } from "../lib/claude";
import { openDatabase } from "../lib/db";
import { loadEmbedder } from "../lib/embeddings";
import { type Answer, findVerses } from "../lib/find-verses";
import { assertIndexReady } from "../lib/vector-index";
import { positiveInteger } from "./env";
import { createRateLimiter } from "./rate-limit";

export const limiter = createRateLimiter({
  perClient: positiveInteger("SEARCHES_PER_MINUTE", 6),
  windowMs: 60_000,
  perClientPerDay: positiveInteger("SEARCHES_PER_VISITOR_PER_DAY", 40),
  perDay: positiveInteger("SEARCHES_PER_DAY", 300),
});

type FindAnswer = (question: string) => Promise<Answer>;
// Next.js may load this file once per route; on globalThis, the model is in memory only once.
const shared = globalThis as { verseService?: Promise<FindAnswer> };

/** Loads the database and the embedding model once. A failed start is retried next time. */
export function getService(): Promise<FindAnswer> {
  shared.verseService ??= start().catch((error: unknown) => {
    shared.verseService = undefined;
    throw error;
  });
  return shared.verseService;
}

async function start(): Promise<FindAnswer> {
  const db = openDatabase();
  try {
    const embedder = await loadEmbedder();
    assertIndexReady(db, embedder);
    const model = createClaudeModel();
    return async (question) => (await findVerses({ db, embedder, model }, question)).answer;
  } catch (error) {
    db.close();
    throw error;
  }
}
