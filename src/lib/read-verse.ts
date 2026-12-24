import type { Db } from "./db";
import type { Language } from "./language";

export interface StoredVerse {
  id: string;
  /** In the language of the translation, e.g. "John 3:16" or "João 3:16". */
  reference: string;
  text: string;
  /** Full name of the translation, e.g. "World English Bible". */
  translation: string;
}

const SELECT_VERSE = `SELECT v.id, v.text, t.name AS translation,
              CASE t.language WHEN 'pt' THEN b.name_pt WHEN 'es' THEN b.name_es ELSE b.name_en END
                || ' ' || v.chapter || ':' || v.verse AS reference
       FROM verses v
       JOIN books b ON b.code = v.book
       JOIN translations t ON t.code = v.translation`;

/** Reads a verse by ID in one translation. Undefined if there is no such verse. */
export function readVerse(db: Db, id: string, translation: string): StoredVerse | undefined {
  return db
    .prepare<[string, string], StoredVerse>(`${SELECT_VERSE} WHERE v.id = ? AND v.translation = ?`)
    .get(id, translation);
}

export type Lookup =
  | { status: "found"; verse: StoredVerse }
  /** The book exists, the chapter or verse does not. */
  | { status: "no_such_verse" }
  /** Not a book we know, more than one possible book, or not a single verse. */
  | { status: "not_understood" };

/** Finds a verse written as people write it: "John 3:16", "1 cor 13.4" or "João 3:16". Also takes our IDs. */
export function lookUpVerse(db: Db, reference: string, language: Language): Lookup {
  const id = parseId(reference) ?? parseReference(db, reference);
  if (!id) return { status: "not_understood" };
  const verse = db
    .prepare<[string, string], StoredVerse>(`${SELECT_VERSE} WHERE v.id = ? AND t.language = ?`)
    .get(id, language);
  return verse ? { status: "found", verse } : { status: "no_such_verse" };
}

/** Book codes count only inside a whole ID: on its own, "Jud" could be Judges or Jude. */
function parseId(reference: string): string | undefined {
  return /^\s*([1-3]?[A-Z]{2,3}\.\d{1,3}\.\d{1,3})\s*$/.exec(reference)?.[1];
}

function parseReference(db: Db, reference: string): string | undefined {
  const [, name, chapter, verse] = /^\s*(.+?)[\s.]*?[\s.](\d{1,3})\s*[:.]\s*(\d{1,3})\s*$/u.exec(reference) ?? [];
  const book = name && findBook(db, name);
  return book && `${book}.${Number(chapter)}.${Number(verse)}`;
}

interface Book {
  code: string;
  names: string[];
}

function findBook(db: Db, name: string): string | undefined {
  const wanted = simplify(name);
  if (wanted.length < 2) return undefined;
  const books: Book[] = db
    .prepare<[], { code: string; en: string; pt: string; es: string }>(
      "SELECT code, name_en AS en, name_pt AS pt, name_es AS es FROM books",
    )
    .all()
    .map(({ code, en, pt, es }) => ({ code, names: [en, pt, es] }));
  const matching = (matches: (known: string) => boolean) =>
    books.filter(({ names }) => names.some(matches)).map(({ code }) => code);

  // In Brazil "Jo" is short for "João", and only "Jó" is Job, so there the accent matters.
  const isShort = wanted.length === 2;
  const [exact] = matching((known) =>
    isShort
      ? known.toLowerCase() === name.trim().normalize("NFC").toLowerCase()
      : [simplify(known), `${simplify(known)}s`].includes(wanted),
  );
  if (exact) return exact;
  // "1 cor" is clear. "Phil" could be two books, and a guess could show the wrong verse.
  const [only, another] = matching((known) => simplify(known).startsWith(wanted));
  return another ? undefined : only;
}

/** "1 João" and "1joao" become the same. */
function simplify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .toLowerCase();
}
