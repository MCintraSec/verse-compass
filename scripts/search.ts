import { openDatabase } from "../src/lib/db";
import { loadEmbedder } from "../src/lib/embeddings";
import { searchVerses } from "../src/lib/search";
import { assertIndexReady } from "../src/lib/vector-index";

const query = process.argv.slice(2).join(" ");
if (!query.trim()) {
  console.error('Usage: npm run search -- "I\'m afraid of losing my job"');
  process.exit(1);
}

const db = openDatabase();
try {
  const embedder = await loadEmbedder();
  assertIndexReady(db, embedder);
  const { language, candidates } = await searchVerses(db, embedder, query, { limit: 10 });
  console.log(`Language: ${language}\n`);
  for (const { reference, text, distance } of candidates) {
    console.log(`${distance.toFixed(3)}  ${reference}\n       ${text}`);
  }
} finally {
  db.close();
}
