import { openDatabase } from "../src/lib/db";
import { loadEmbedder } from "../src/lib/embeddings";
import { buildIndex } from "../src/lib/vector-index";

const REPORT_EVERY = 5_000;

const db = openDatabase({ readonly: false });
try {
  console.log("Loading the embedding model (about 135 MB on the first run)...");
  const embedder = await loadEmbedder();
  const startedAt = performance.now();
  let nextReport = REPORT_EVERY;

  const added = await buildIndex(db, embedder, {
    onProgress(done, total) {
      if (done < nextReport && done < total) return;
      nextReport = done + REPORT_EVERY;
      console.log(`${done}/${total} verses`);
    },
  });
  const seconds = Math.round((performance.now() - startedAt) / 1000);
  console.log(added === 0 ? "Index already up to date." : `Indexed ${added} verses in ${seconds}s.`);
} finally {
  db.close();
}
