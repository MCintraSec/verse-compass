import { existsSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { load } from "sqlite-vec";

export type Db = Database.Database;

const DEFAULT_PATH = path.join(process.cwd(), "data", "bible.db");

// Larger than the database file, so all of it can be mapped.
const MAPPED_BYTES = 256 * 1024 * 1024;

export function openDatabase({ readonly = true } = {}): Db {
  const file = process.env.DATABASE_PATH ?? DEFAULT_PATH;
  // The comment inside the call stops Next.js from packing the whole project with the route.
  if (!existsSync(/* turbopackIgnore: true */ file)) {
    throw new Error(`No database at ${file}. Run: npm run setup`);
  }
  const db = new Database(file, { readonly });
  load(db);
  // Every search scans all vectors. Mapping the file into memory avoids reading it from disk
  // each time: 2 s became 0.02 s per scan in Docker on a laptop.
  db.pragma(`mmap_size = ${MAPPED_BYTES}`);
  return db;
}
