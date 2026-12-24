import { findCrisisSigns } from "./crisis";
import type { Db } from "./db";
import type { Embedder } from "./embeddings";
import { detectLanguage, type Language } from "./language";
import type { Mood } from "./mood";
import { type Candidate, searchVerses } from "./search";
import { type Rejection, type ShownVerse, verifyPicks } from "./verify";
import { ModelDeclinedError, type Pick, type Plan, type VerseModel } from "./verse-model";

export interface Answer {
  /** "none": nothing fits. "declined": the model would not answer. */
  status: "found" | "none" | "declined";
  language: Language;
  verses: ShownVerse[];
  /** Show where to get help, whatever the status. */
  showHelplines: boolean;
  /** The scene behind the page. */
  mood: Mood;
}

/** What happened on the way to the answer. Used by the evals; never sent to the browser. */
export interface Trace {
  phrases: string[];
  candidates: Candidate[];
  picks: Pick[];
  rejected: Rejection[];
}

export interface Dependencies {
  db: Db;
  embedder: Embedder;
  model: VerseModel;
  onRejected?: (rejection: Rejection) => void;
}

/** Question → search phrases → candidates → picks → verification → answer. */
export async function findVerses(
  { db, embedder, model, onRejected = logRejection }: Dependencies,
  question: string,
  pageLanguage?: Language,
): Promise<{ answer: Answer; trace: Trace }> {
  const language = detectLanguage(question, pageLanguage);
  // If the model would not even look, we cannot rule out danger, so the helplines are shown.
  const { phrases, inCrisis, mood } = await unlessDeclined<Plan>(model.plan(question, language), {
    phrases: [],
    inCrisis: true,
    mood: "dawn",
  });
  const showHelplines = inCrisis || findCrisisSigns(question) !== null;
  // Nothing to look for, so the second and more expensive call is skipped. Never in a crisis.
  if (phrases.length === 0 && !showHelplines) {
    return {
      answer: { status: "none", language, verses: [], showHelplines, mood: "dawn" },
      trace: { phrases, candidates: [], picks: [], rejected: [] },
    };
  }
  const { candidates } = await searchVerses(db, embedder, question, { phrases, language });
  const picks = await unlessDeclined(model.pick(question, language, candidates), null);

  // The only way from the model's picks to the answer is through the verifier.
  const { verses, rejected } = verifyPicks(db, candidates, picks ?? []);
  rejected.forEach(onRejected);

  const status = picks === null ? "declined" : verses.length > 0 ? "found" : "none";
  // In danger the page stays as it was: a cheerful scene chosen by mistake would hurt.
  const scene = status === "found" && !showHelplines ? mood : "dawn";
  return {
    answer: { status, language, verses, showHelplines, mood: scene },
    trace: { phrases, candidates, picks: picks ?? [], rejected },
  };
}

async function unlessDeclined<T>(result: Promise<T>, fallback: T): Promise<T> {
  try {
    return await result;
  } catch (error) {
    if (error instanceof ModelDeclinedError) return fallback;
    throw error;
  }
}

/** Logs the ID and the reason, never the question: people write private things here. */
function logRejection({ id, reason }: Rejection): void {
  console.warn(JSON.stringify({ event: "pick_rejected", reason, id: id.slice(0, 40) }));
}
