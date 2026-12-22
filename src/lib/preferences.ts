import type { Language } from "./language";
import { SITE_LANGUAGES } from "./site-text";

export type Theme = "light" | "dark";

const YEAR_SECONDS = 31_536_000;

/** The visitor's own choice, then the browser's languages in order, then English. */
export function chooseLanguage(cookie: string | undefined, acceptLanguage: string | null): Language {
  const chosen = SITE_LANGUAGES.find((language) => language === cookie);
  if (chosen) return chosen;

  const accepted = (acceptLanguage ?? "")
    .split(",")
    .map((entry) => {
      const [tag = "", ...parameters] = entry.trim().toLowerCase().split(";");
      const quality = parameters.find((parameter) => parameter.trim().startsWith("q="));
      return { language: tag.split("-")[0], quality: quality ? Number(quality.trim().slice(2)) : 1 };
    })
    .filter(({ quality }) => quality > 0)
    .sort((a, b) => b.quality - a.quality);
  for (const { language } of accepted) {
    const known = SITE_LANGUAGES.find((candidate) => candidate === language);
    if (known) return known;
  }
  return "en";
}

/** Undefined means the page follows the device. */
export function chooseTheme(cookie: string | undefined): Theme | undefined {
  return cookie === "light" || cookie === "dark" ? cookie : undefined;
}

export function preferenceCookie(name: "language" | "theme", value: string): string {
  return `${name}=${value}; Path=/; Max-Age=${YEAR_SECONDS}; SameSite=Lax`;
}
