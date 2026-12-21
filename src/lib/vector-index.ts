import type { Db } from "./db";
import type { Embedder } from "./embeddings";

const DEFAULT_BATCH_SIZE = 64;

interface BuildOptions {
  batchSize?: number;
  onProgress?: (done: number, total: number) => void;
}

interface PendingVerse {
  row_id: number;
  language: string;
  text: string;
}

/** Embeds every verse that has no vector yet. Returns how many were added. */
export async function buildIndex(
  db: Db,
  embedder: Embedder,
  { batchSize = DEFAULT_BATCH_SIZE, onProgress }: BuildOptions = {},
): Promise<number> {
  prepareTables(db, embedder);

  // Similar lengths together: a batch is padded to its longest verse, so mixing wastes work.
  const pending = db
    .prepare<[], PendingVerse>(
      `SELECT v.row_id, t.language, v.text
       FROM verses v JOIN translations t ON t.code = v.translation
       WHERE v.row_id NOT IN (SELECT row_id FROM verse_vectors)
       ORDER BY length(v.text)`,
    )
    .all();

  const insert = db.prepare(
    "INSERT INTO verse_vectors (row_id, language, embedding) VALUES (?, ?, ?)",
  );
  const saveBatch = db.transaction((batch: PendingVerse[], vectors: Float32Array[]) => {
    batch.forEach((verse, i) => {
      // sqlite-vec only accepts integer keys passed as BigInt.
      insert.run(BigInt(verse.row_id), verse.language, vectors[i]);
    });
  });

  for (let start = 0; start < pending.length; start += batchSize) {
    const batch = pending.slice(start, start + batchSize);
    const vectors = await embedder.embed(batch.map((verse) => verse.text));
    saveBatch(batch, vectors);
    onProgress?.(start + batch.length, pending.length);
  }
  return pending.length;
}

/** Fails early, with the fix, when searching would give wrong or partial results. */
export function assertIndexReady(db: Db, embedder: Embedder): void {
  const storedModel = readIndexModel(db);
  if (storedModel === undefined) {
    throw new Error("The search index does not exist. Run: npm run embed");
  }
  if (storedModel !== embedder.id) {
    throw new Error(`The index was built with ${storedModel}, not ${embedder.id}. Run: npm run embed`);
  }
  const count = (table: string) =>
    db.prepare<[], number>(`SELECT COUNT(*) FROM ${table}`).pluck().get();
  if (count("verse_vectors") !== count("verses")) {
    throw new Error("The search index is incomplete. Run: npm run embed");
  }
}

function prepareTables(db: Db, embedder: Embedder): void {
  if (readIndexModel(db) === embedder.id) return;
  db.transaction(() => {
    db.exec(`
      DROP TABLE IF EXISTS verse_vectors;
      DROP TABLE IF EXISTS index_info;
      CREATE TABLE index_info (model TEXT NOT NULL);
      CREATE VIRTUAL TABLE verse_vectors USING vec0(
        row_id INTEGER PRIMARY KEY,
        language TEXT PARTITION KEY,
        embedding FLOAT[${embedder.dimensions}] distance_metric=cosine
      );
    `);
    db.prepare("INSERT INTO index_info VALUES (?)").run(embedder.id);
  })();
}

function readIndexModel(db: Db): string | undefined {
  const exists = db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'index_info'").get();
  if (!exists) return undefined;
  return db.prepare<[], string>("SELECT model FROM index_info").pluck().get();
}
