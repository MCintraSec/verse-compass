import Database from "better-sqlite3";
import { load } from "sqlite-vec";
import type { Db } from "./db";
import type { Embedder } from "./embeddings";

/** Maps a few keywords to fixed directions, so tests control what is "close". */
export const fakeEmbedder: Embedder = {
  id: "fake@1",
  dimensions: 3,
  embed: async (texts) => texts.map(vectorFor),
};

function vectorFor(text: string): Float32Array {
  const lower = text.toLowerCase();
  const raw = [
    /fear|afraid|medo|miedo/.test(lower) ? 1 : 0.1,
    /thank|obrigad|graças|gracias/.test(lower) ? 1 : 0.1,
    0.1,
  ];
  const length = Math.hypot(...raw);
  return Float32Array.from(raw, (value) => value / length);
}

const VERSES = [
  ["ISA.41.10", "ISA", 41, 10, "Don't be afraid, for I am with you.", "Não tema, não tenha medo.", "No temas, no tengas miedo."],
  ["PSA.56.3", "PSA", 56, 3, "When I am in fear, I will trust.", "Quando eu tiver medo, confiarei em Deus.", "Cuando tenga miedo, confiaré en Dios."],
  ["1TH.5.18", "1TH", 5, 18, "In everything give thanks.", "Em tudo deem graças.", "Dad gracias en todo."],
] as const;

export function createTestDb(): Db {
  const db = new Database(":memory:");
  load(db);
  db.exec(`
    CREATE TABLE books (code TEXT PRIMARY KEY, position INTEGER, name_en TEXT, name_pt TEXT, name_es TEXT);
    CREATE TABLE translations (code TEXT PRIMARY KEY, language TEXT, name TEXT);
    CREATE TABLE verses (
      row_id INTEGER PRIMARY KEY, id TEXT, translation TEXT, book TEXT,
      chapter INTEGER, verse INTEGER, text TEXT, UNIQUE (id, translation)
    );
    INSERT INTO books VALUES ('ISA', 23, 'Isaiah', 'Isaías', 'Isaías'), ('PSA', 19, 'Psalm', 'Salmo', 'Salmo'),
      ('1TH', 52, '1 Thessalonians', '1 Tessalonicenses', '1 Tesalonicenses');
    INSERT INTO translations VALUES ('web', 'en', 'World English Bible'),
      ('pbm', 'pt', 'Bíblia Portuguesa Mundial'), ('sbl', 'es', 'Santa Biblia libre para el mundo');
  `);
  const insert = db.prepare(
    "INSERT INTO verses (id, translation, book, chapter, verse, text) VALUES (?, ?, ?, ?, ?, ?)",
  );
  for (const [id, book, chapter, verse, en, pt, es] of VERSES) {
    insert.run(id, "web", book, chapter, verse, en);
    insert.run(id, "pbm", book, chapter, verse, pt);
    insert.run(id, "sbl", book, chapter, verse, es);
  }
  return db;
}
