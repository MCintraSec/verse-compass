import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { openDatabase } from "./db";

let folder: string;
let file: string;
beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "verse-compass-"));
  file = path.join(folder, "bible.db");
  vi.stubEnv("DATABASE_PATH", file);
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true });
});

test("says how to create the database when it is missing", () => {
  expect(() => openDatabase()).toThrow(/npm run setup/);
});

test("opens read-only by default, with vector search available", () => {
  new Database(file).exec("CREATE TABLE verses (text TEXT)").close();
  const db = openDatabase();
  try {
    expect(db.prepare("SELECT vec_version()").pluck().get()).toMatch(/^v/);
    expect(() => db.exec("DELETE FROM verses")).toThrow(/readonly/);
  } finally {
    db.close();
  }
});
