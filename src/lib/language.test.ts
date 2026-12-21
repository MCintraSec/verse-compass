import { describe, expect, test } from "vitest";
import { detectLanguage } from "./language";

describe("detectLanguage", () => {
  test.each(["I'm afraid of losing my job", "my son is sick", "divorce", "im so tired"])(
    "recognizes English: %s",
    (text) => expect(detectLanguage(text)).toBe("en"),
  );

  test.each(["tô com medo de perder meu emprego", "meu filho ta doente", "luto", "ansiedade"])(
    "recognizes Portuguese: %s",
    (text) => expect(detectLanguage(text)).toBe("pt"),
  );

  test.each(["😀", "1234", "???"])("falls back to English when there is no language: %s", (text) =>
    expect(detectLanguage(text)).toBe("en"),
  );
});
