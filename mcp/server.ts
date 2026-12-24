import { type CallToolResult, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { type Country, guessCountry } from "../src/lib/country";
import { findCrisisSigns } from "../src/lib/crisis";
import type { Db } from "../src/lib/db";
import type { Embedder } from "../src/lib/embeddings";
import { HELP_WORDS, HELPLINE_DIRECTORY, helpItems } from "../src/lib/helplines";
import { detectLanguage, type Language, LANGUAGES } from "../src/lib/language";
import { MAX_QUESTION_LENGTH } from "../src/lib/limits";
import { lookUpVerse } from "../src/lib/read-verse";
import { searchVerses } from "../src/lib/search";

const MAX_PHRASES = 6;
const DEFAULT_CANDIDATES = 15;
const MAX_CANDIDATES = 30;

const INSTRUCTIONS = `Finds real Bible verses for what someone is going through, in English, Portuguese or Spanish.
- Never quote a verse from memory. Quote only text returned by these tools, word for word, with its reference and translation.
- find_verses returns candidates, not answers. Show the 1 to 5 that truly fit and say in your own words why. If none fits, say so.
- If a result has "help", show it before anything else.`;

const verseSchema = z.object({ id: z.string(), reference: z.string(), text: z.string(), translation: z.string() });
const languageSchema = z.enum(LANGUAGES);

interface Dependencies {
  db: Db;
  embedder: Embedder;
  /** Whose helplines to show. By default, where the computer running this server is. */
  country?: Country | undefined;
}

/**
 * The same search and the same database as the site, without calling the Claude API: the
 * assistant on the other side does what Claude does there, writing phrases and choosing. Verse
 * text is still only ever read from the database, but what the assistant writes afterwards is
 * out of our reach, unlike on the site.
 */
export function createVerseServer({ db, embedder, country = localCountry() }: Dependencies): McpServer {
  const server = new McpServer({ name: "verse-compass", version: "0.1.0" }, { instructions: INSTRUCTIONS });
  const annotations = { readOnlyHint: true, openWorldHint: false };

  server.registerTool(
    "find_verses",
    {
      title: "Find verses for a situation",
      description:
        "Searches the whole Bible by meaning for verses that fit a feeling or situation. Returns candidates with their exact text. They are not ranked by fit: read them all and choose.",
      annotations,
      inputSchema: z.object({
        situation: z
          .string()
          .trim()
          .min(1)
          .max(MAX_QUESTION_LENGTH)
          .describe("What the person is going through, in their own words."),
        phrases: z
          .array(z.string().trim().min(1).max(MAX_QUESTION_LENGTH))
          .max(MAX_PHRASES)
          .default([])
          .describe(
            "Up to 6 short phrases saying what fitting verses would say, in the person's language, such as 'God gives strength to the tired'. Used only to search. Results are much better with them.",
          ),
        may_be_in_danger: z
          .boolean()
          .default(false)
          .describe("True if the person may be thinking of suicide or self-harm, or someone may be hurting them."),
        language: languageSchema.optional().describe("Detected from the situation when left out."),
        limit: z.number().int().min(1).max(MAX_CANDIDATES).default(DEFAULT_CANDIDATES),
      }),
      outputSchema: z.object({
        language: languageSchema,
        help: z.string().optional().describe("Show this first, before any verse."),
        candidates: z.array(verseSchema),
      }),
    },
    async ({ situation, phrases, may_be_in_danger, language: asked, limit }): Promise<CallToolResult> => {
      const language = asked ?? detectLanguage(situation);
      const inDanger = may_be_in_danger || findCrisisSigns(situation, language) !== null;
      const help = inDanger ? helpText(country, language) : undefined;
      try {
        const found = await searchVerses(db, embedder, situation, { phrases, language, limit });
        const candidates = found.candidates.map(({ id, reference, text, translation }) => ({
          id,
          reference,
          text,
          translation: translationName(db, translation),
        }));
        return {
          content: textBlocks(help, ...candidates.map(written)),
          structuredContent: { language, ...(help && { help }), candidates },
        };
      } catch (error) {
        // The situation stays out of the log: people write private things here.
        console.error(`find_verses failed: ${error instanceof Error ? error.name : "unknown"}`);
        // Help must not depend on the search working.
        return { content: textBlocks(help, "The search failed. Do not quote verses from memory."), isError: true };
      }
    },
  );

  server.registerTool(
    "get_verse",
    {
      title: "Read one verse",
      description:
        "Reads the exact text of one verse. Use it before quoting any verse, and to check whether a reference exists.",
      annotations,
      inputSchema: z.object({
        reference: z.string().trim().min(1).max(60).describe("One verse, such as 'John 3:16', 'João 3:16' or 'JHN.3.16'."),
        language: languageSchema.default("en").describe("Language of the translation to read."),
      }),
      outputSchema: z.object({
        status: z.enum(["found", "no_such_verse", "not_understood"]),
        verse: verseSchema.optional(),
      }),
    },
    async ({ reference, language }): Promise<CallToolResult> => {
      const result = lookUpVerse(db, reference, language);
      const text =
        result.status === "found"
          ? written(result.verse)
          : result.status === "no_such_verse"
            ? "This verse does not exist in this translation. Do not quote it."
            : "Could not tell which verse this is. Send one verse, with the full name of the book, such as 'John 3:16'.";
      return { content: textBlocks(text), structuredContent: { ...result } };
    },
  );

  return server;
}

function localCountry(): Country | undefined {
  return guessCountry(Intl.DateTimeFormat().resolvedOptions().timeZone, []);
}

function helpText(country: Country | undefined, language: Language): string {
  const words = HELP_WORDS[language];
  const lines = country
    ? helpItems(country, language).map(({ before, number, after }) => `- ${before} ${number}${after}`)
    : [`- ${words.localEmergency}`];
  return [words.title, words.body, ...lines, `- ${words.directory}: ${HELPLINE_DIRECTORY}`].join("\n");
}

function written({ id, reference, translation, text }: z.infer<typeof verseSchema>): string {
  return `${reference} (${translation}) [${id}]\n${text}`;
}

function textBlocks(...texts: (string | undefined)[]): CallToolResult["content"] {
  return texts.filter((text) => text !== undefined).map((text) => ({ type: "text", text }));
}

function translationName(db: Db, code: string): string {
  return db.prepare<[string], string>("SELECT name FROM translations WHERE code = ?").pluck().get(code) ?? code;
}
