import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { isModelDownloaded, loadEmbedder } from "./embeddings";

const REAL_CACHE = path.join(process.cwd(), "data", "models");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("loadEmbedder", () => {
  // The site runs with no route to the internet, so needing even one request would break it.
  // Skipped where the model was never downloaded, such as in CI.
  test.skipIf(!isModelDownloaded(REAL_CACHE))("loads the downloaded model without the network", async () => {
    const fetchMock = vi.fn(() => Promise.reject(new Error("no network")));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NODE_ENV", "production");

    const embedder = await loadEmbedder();
    const [fear, afraid, bread] = await embedder.embed(["I am scared", "I feel afraid", "Bake the bread"]);

    const similarity = (a: Float32Array, b: Float32Array) => a.reduce((sum, value, i) => sum + value * b[i]!, 0);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(fear).toHaveLength(embedder.dimensions);
    expect(similarity(fear!, afraid!)).toBeGreaterThan(similarity(fear!, bread!));
  }, 60_000);

  test("stops with the fix, instead of downloading, when the live site has no model", async () => {
    const empty = mkdtempSync(path.join(tmpdir(), "models-"));
    vi.stubEnv("MODEL_CACHE_DIR", empty);
    vi.stubEnv("NODE_ENV", "production");
    try {
      await expect(loadEmbedder()).rejects.toThrow("npm run setup");
    } finally {
      rmSync(empty, { recursive: true });
    }
  });
});
