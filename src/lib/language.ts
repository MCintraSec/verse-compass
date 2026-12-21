import { eld } from "eld/large";

export const LANGUAGES = ["en", "pt"] as const;
export type Language = (typeof LANGUAGES)[number];

const FALLBACK: Language = "en";

const detector = eld.newInstance();
detector.setLanguageSubset([...LANGUAGES]);

export function detectLanguage(text: string): Language {
  return LANGUAGES.find((language) => language === detector.detect(text).language) ?? FALLBACK;
}
