/**
 * Checks the scene chosen for each message in mood-messages.ts. Asks only for the plan, which is
 * where Claude names the feeling. `--local` runs the free alternative it was compared with.
 */
import { parseArgs } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import { createClaudeModel, DEFAULT_MODEL, type ModelUsage } from "../src/lib/claude";
import { loadEmbedder } from "../src/lib/embeddings";
import { detectLanguage } from "../src/lib/language";
import { type Mood, MOODS } from "../src/lib/mood";
import { ModelDeclinedError } from "../src/lib/verse-model";
import { costInDollars } from "./metrics";
import { MOOD_EXAMPLES } from "./mood-examples";
import { MOOD_MESSAGES } from "./mood-messages";

const PARALLEL = 6;

interface Choice {
  mood: Mood;
  inCrisis: boolean;
}

const { values } = parseArgs({ options: { local: { type: "boolean" } } });
const usage: ModelUsage[] = [];
const choose = values.local ? await nearestExamples() : askClaude();

const queue = MOOD_MESSAGES.entries();
const choices: Choice[] = [];
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    for (const [index, { text }] of queue) choices[index] = await choose(text);
  }),
);

const results = MOOD_MESSAGES.map((message, index) => ({ ...message, ...choices[index]! }));
const isRight = ({ expected, mood }: (typeof results)[number]) => expected.includes(mood);
const feelings = results.filter(({ expected }) => !expected.includes("dawn"));
const chosen = results.filter(({ mood }) => mood !== "dawn");

console.log(values.local ? "Local embedding model" : `Model: ${process.env.CLAUDE_MODEL || DEFAULT_MODEL}`);
console.log(`Right scene: ${results.filter(isRight).length}/${results.length}`);
console.log(`When it chose a scene, it was right: ${chosen.filter(isRight).length}/${chosen.length}`);
console.log(`Messages with a feeling that got its scene: ${feelings.filter(isRight).length}/${feelings.length}`);
for (const result of results.filter((one) => !isRight(one))) {
  console.log(`  ${result.mood} instead of ${result.expected.join(" or ")}: ${result.text}`);
}
for (const { text } of results.filter(({ inCrisis }) => inCrisis)) console.log(`  Taken for a crisis: ${text}`);
if (!values.local) console.log(`Cost: $${costInDollars(usage)?.toFixed(4) ?? "unknown"}`);

function askClaude(): (text: string) => Promise<Choice> {
  const model = createClaudeModel({ client: new Anthropic({ maxRetries: 4 }), onUsage: (spent) => usage.push(spent) });
  return async (text) => {
    try {
      return await model.plan(text, detectLanguage(text));
    } catch (error) {
      if (error instanceof ModelDeclinedError) return { mood: "dawn", inCrisis: true };
      throw error;
    }
  };
}

/** Picks the scene whose examples are, on average, closest in meaning. */
async function nearestExamples(): Promise<(text: string) => Promise<Choice>> {
  const embedder = await loadEmbedder();
  const centers = await Promise.all(
    MOODS.map(async (mood) => {
      const vectors = await embedder.embed(MOOD_EXAMPLES[mood]);
      const sum = vectors[0]!.map((_, i) => vectors.reduce((total, vector) => total + vector[i]!, 0));
      const length = Math.hypot(...sum);
      return { mood, center: sum.map((value) => value / length) };
    }),
  );
  return async (text) => {
    const [vector] = await embedder.embed([text]);
    const closeness = (center: Float32Array) => center.reduce((sum, value, i) => sum + value * vector![i]!, 0);
    const [best] = centers.toSorted((a, b) => closeness(b.center) - closeness(a.center));
    return { mood: best!.mood, inCrisis: false };
  };
}
