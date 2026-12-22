import { describe, expect, test } from "vitest";
import { chooseLanguage, chooseTheme, preferenceCookie } from "./preferences";

describe("chooseLanguage", () => {
  test.each([
    ["pt-BR,pt;q=0.9,en;q=0.8", "pt"],
    ["en-US,en;q=0.9,pt;q=0.8", "en"],
    ["fr-FR,fr;q=0.9,pt;q=0.5,en;q=0.4", "pt"],
    ["en;q=0.3, pt;q=0.7", "pt"],
    ["pt;q=0, en;q=0.1", "en"],
    ["PT-br", "pt"],
    ["es-MX,es;q=0.9,en;q=0.8", "es"],
    ["de-DE,de;q=0.9", "en"],
    ["*", "en"],
    ["", "en"],
    [null, "en"],
  ])("follows the browser's languages: %s", (header, language) => {
    expect(chooseLanguage(undefined, header)).toBe(language);
  });

  test("prefers what the visitor picked over the browser", () => {
    expect(chooseLanguage("en", "pt-BR")).toBe("en");
  });

  test.each(["xx", "", "constructor", "<script>"])("ignores a cookie it does not know: %s", (cookie) => {
    expect(chooseLanguage(cookie, "pt-BR")).toBe("pt");
  });
});

describe("chooseTheme", () => {
  test("keeps the visitor's choice and otherwise leaves it to the system", () => {
    expect(chooseTheme("dark")).toBe("dark");
    expect(chooseTheme("light")).toBe("light");
    expect(chooseTheme("blue")).toBeUndefined();
    expect(chooseTheme(undefined)).toBeUndefined();
  });
});

test("a preference lasts a year and is never sent to other sites", () => {
  expect(preferenceCookie("language", "pt")).toBe("language=pt; Path=/; Max-Age=31536000; SameSite=Lax");
});
