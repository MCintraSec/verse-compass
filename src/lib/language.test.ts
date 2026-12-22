import { describe, expect, test } from "vitest";
import { detectLanguage } from "./language";

describe("detectLanguage", () => {
  test.each(["I'm afraid of losing my job", "my son is sick", "divorce", "im so tired"])(
    "recognizes English: %s",
    (text) => expect(detectLanguage(text)).toBe("en"),
  );

  test.each(["tô com medo de perder meu emprego", "meu filho ta doente", "ansiedade"])(
    "recognizes Portuguese: %s",
    (text) => expect(detectLanguage(text)).toBe("pt"),
  );

  test.each(["tengo miedo de perder mi trabajo", "mi hijo está enfermo", "ansiedad", "estoy triste"])(
    "recognizes Spanish: %s",
    (text) => expect(detectLanguage(text)).toBe("es"),
  );

  test.each([
    ["luto", "pt"],
    ["luto", "es"],
    ["divorcio", "pt"],
    ["triste", "es"],
    ["insomnio", "es"],
    ["grief", "en"],
  ] as const)("trusts the page's language for a word that says little: %s (%s)", (text, page) => {
    expect(detectLanguage(text, page)).toBe(page);
  });

  test.each([
    ["estoy triste", "pt", "es"],
    ["sinto falta dele", "es", "pt"],
    ["quero morrer", "es", "pt"],
    ["my son is sick", "pt", "en"],
    ["medo", "es", "pt"],
    ["tengo miedo de perder mi trabajo", "en", "es"],
  ] as const)("follows the message, not the page, when it is clear: %s", (text, page, language) => {
    expect(detectLanguage(text, page)).toBe(language);
  });

  test.each(["😀", "1234", "???"])("falls back to English when there is no language: %s", (text) =>
    expect(detectLanguage(text)).toBe("en"),
  );
});
