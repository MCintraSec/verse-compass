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

export async function loadEmbedder(): Promise<Embedder> {
  env.cacheDir = process.env.MODEL_CACHE_DIR ?? path.join(process.cwd(), "data", "models");
  const extract = await pipeline("feature-extraction", MODEL, { dtype: DTYPE, revision: REVISION });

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
