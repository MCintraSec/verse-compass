import { describe, expect, test } from "vitest";
import { COUNTRIES } from "./country";
import { countryNames, helpItems, helpSources } from "./helplines";
import { LANGUAGES } from "./language";

const written = (country: (typeof COUNTRIES)[number], language: (typeof LANGUAGES)[number]) =>
  helpItems(country, language).map(({ before, number, after }) => `${before} ${number}${after}`);

describe("helpItems", () => {
  test("lists emergencies first, then someone to talk to, then help with violence", () => {
    expect(written("BR", "pt")).toEqual([
      "Perigo imediato: ligue 190 (polícia)",
      "Perigo imediato: ligue 192 (ambulância)",
      "Para conversar com alguém: ligue 188 (CVV), a qualquer hora",
      "Violência contra a mulher: ligue 180, a qualquer hora",
    ]);
  });

  test("keeps the reader's language when the country speaks another", () => {
    expect(written("PT", "en")).toEqual([
      "Immediate danger: call 112",
      "To talk to someone: call 1411, any time",
      "Violence at home: call 800 202 148, any time",
    ]);
  });

  test("says which option to press and when texting works", () => {
    expect(written("PE", "es")).toContain("Para hablar con alguien: llama al 113, opción 5, a cualquier hora");
    expect(written("US", "en")).toContain("To talk to someone: call or text 988, any time");
  });

  test("points to Spanish on 988 in the United States only", () => {
    expect(written("US", "es")).toContain("Para hablar con alguien: llama o escribe al 988, opción 2, a cualquier hora");
    expect(written("CA", "es")).toContain("Para hablar con alguien: llama o escribe al 988, a cualquier hora");
  });

  test("does not promise a line is always open when its source does not", () => {
    expect(written("CL", "es")).toContain("Violencia contra la mujer: llama al 1455");
  });

  test.each(COUNTRIES)("has an emergency number, someone to talk to and a source for each in %s", (country) => {
    for (const language of LANGUAGES) {
      const items = helpItems(country, language);
      expect(items.length).toBeGreaterThanOrEqual(2);
      expect(items.every(({ number }) => /^\*?\d[\d ]*$/.test(number))).toBe(true);
    }
    expect(helpSources(country)).toHaveLength(helpItems(country, "en").length);
    expect(helpSources(country).every((source) => source.startsWith("https://"))).toBe(true);
  });
});

test("names countries in the reader's language and order", () => {
  const names = countryNames("pt").map(({ name }) => name);
  expect(names).toContain("Reino Unido");
  expect(names[0]).toBe("Argentina");
  expect(names.indexOf("Espanha")).toBeLessThan(names.indexOf("Estados Unidos"));
});
