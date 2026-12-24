import type { Language } from "./language";
import type { Mood } from "./mood";
import type { Candidate } from "./search";

/** What the LLM claims to have chosen. Untrusted until `verifyPicks` has checked it. */
export interface Pick {
  id: string;
  explanation: string;
}

export interface Plan {
  /** Short descriptions of what would help, used only to search. */
  phrases: string[];
  /** The person may be at risk of harm, so the site shows where to get help. */
  inCrisis: boolean;
  /** The scene for what the person feels. Only decoration: nothing else depends on it. */
  mood: Mood;
}

/** The two things the app asks of an LLM. Tests replace it with one that misbehaves. */
export interface VerseModel {
  plan(question: string, language: Language): Promise<Plan>;
  pick(question: string, language: Language, candidates: Candidate[]): Promise<Pick[]>;
}

/** The model declined to answer, which is different from finding no fitting verse. */
export class ModelDeclinedError extends Error {
  override name = "ModelDeclinedError";
}

export class ModelOutputError extends Error {
  override name = "ModelOutputError";
}
