import { describe, expect, test } from "vitest";
import { COUNTRIES, guessCountry } from "./country";

describe("guessCountry", () => {
  test.each([
    ["America/Sao_Paulo", "BR"],
    ["Europe/Lisbon", "PT"],
    ["Atlantic/Azores", "PT"],
    ["America/New_York", "US"],
    ["America/Indiana/Knox", "US"],
    ["America/Argentina/Buenos_Aires", "AR"],
    ["America/Buenos_Aires", "AR"],
    ["Europe/London", "GB"],
    ["Australia/Perth", "AU"],
  ])("finds the country of %s", (timeZone, country) => {
    expect(guessCountry(timeZone, [])).toBe(country);
  });

  test("believes the time zone over the language", () => {
    expect(guessCountry("Europe/Lisbon", ["pt-BR"])).toBe("PT");
  });

  test("does not guess from the language when the time zone is of a country without a list", () => {
    expect(guessCountry("Europe/Paris", ["pt-BR"])).toBeUndefined();
    expect(guessCountry("Africa/Luanda", ["pt-PT"])).toBeUndefined();
  });

  test.each([undefined, "UTC", "Etc/GMT+3"])("uses the first language with a known country when the time zone is %s", (timeZone) => {
    expect(guessCountry(timeZone, ["pt", "pt-BR", "en-US"])).toBe("BR");
    expect(guessCountry(timeZone, ["es-419", "en"])).toBeUndefined();
  });

  test.each([...COUNTRIES])("knows every time zone of %s", (country) => {
    const timeZones = new Intl.Locale(`und-${country}`).getTimeZones() ?? [];
    expect(timeZones.length).toBeGreaterThan(0);
    expect(timeZones.filter((timeZone) => guessCountry(timeZone, []) !== country)).toEqual([]);
  });
});
