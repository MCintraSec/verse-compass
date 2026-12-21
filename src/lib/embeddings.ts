import { existsSync } from "node:fs";
import path from "node:path";
import { env, pipeline } from "@huggingface/transformers";

export interface Embedder {
  /** Identifies the exact model; vectors from different models are not comparable. */
  id: string;
  dimensions: number;
  embed(texts: string[]): Promise<Float32Array[]>;
}

// Chosen by measurement over five alternatives; see "Choosing the embedding model" in the README.
const MODEL = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
// Pinned so a change upstream can't silently make stored vectors stale.
const REVISION = "2c4055b12046f11709e9df2c122e59ffbdc2f900";
const DTYPE = "q8";
const DIMENSIONS = 384;

// Every file the model needs. If one is missing, for example after a cut-off download, the
// library fails later with an error that does not say why.
const FILES = ["config.json", "tokenizer.json", "tokenizer_config.json", "onnx/model_quantized.onnx"];

export function isModelDownloaded(cacheDir: string): boolean {
  return FILES.every((file) => existsSync(/* turbopackIgnore: true */ path.join(cacheDir, MODEL, REVISION, file)));
}

export async function loadEmbedder(): Promise<Embedder> {
  const cacheDir = process.env.MODEL_CACHE_DIR ?? path.join(process.cwd(), "data", "models");
  if (!isModelDownloaded(cacheDir)) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`No complete embedding model in ${cacheDir}. Run: npm run setup`);
    }
    env.cacheDir = cacheDir;
    await pipeline("feature-extraction", MODEL, { dtype: DTYPE, revision: REVISION });
  }

  // Given a model name, the library asks huggingface.co which files exist even when all of them
  // are here, and the live site has no internet. Treating the folder as a local model avoids it.
  env.allowRemoteModels = false;
  env.localModelPath = path.join(cacheDir, MODEL);
  const extract = await pipeline("feature-extraction", REVISION, { dtype: DTYPE });

  return {
    id: `${MODEL}@${REVISION.slice(0, 7)}/${DTYPE}`,
    dimensions: DIMENSIONS,
    async embed(texts) {
      const output = await extract(texts, { pooling: "mean", normalize: true });
      const flat = output.data as Float32Array;
      return texts.map((_, i) => flat.slice(i * DIMENSIONS, (i + 1) * DIMENSIONS));
    },
  };
}
