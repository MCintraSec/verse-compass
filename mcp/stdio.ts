/** Runs the MCP server for an assistant on this computer. See "Use it from an AI assistant" in the README. */
import path from "node:path";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { openDatabase } from "../src/lib/db";
import { loadEmbedder } from "../src/lib/embeddings";
import { assertIndexReady } from "../src/lib/vector-index";
import { createVerseServer } from "./server";

// The assistant starts this from a folder of its own, so the data is found from this file.
const data = path.join(import.meta.dirname, "..", "data");
process.env.DATABASE_PATH ??= path.join(data, "bible.db");
process.env.MODEL_CACHE_DIR ??= path.join(data, "models");

const db = openDatabase();
const embedder = await loadEmbedder();
assertIndexReady(db, embedder);

serveStdio(() => createVerseServer({ db, embedder }), {
  onerror: (error) => console.error(`MCP error: ${error.name}`),
});
// stdout belongs to the protocol, so messages go to stderr.
console.error("Verse Compass is ready.");
