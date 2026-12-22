import { eld } from "eld/large";

export const LANGUAGES = ["en", "pt", "es"] as const;
export type Language = (typeof LANGUAGES)[number];

const FALLBACK: Language = "en";
// How close the page's language must come to the best match. Below this, "medo" typed on the
// Spanish page is still Portuguese; above it, "luto" is Spanish there.
const CLOSE_ENOUGH = 0.7;

const detector = eld.newInstance();
detector.setLanguageSubset([...LANGUAGES]);

/**
 * A single word often exists in more than one language ("luto", "triste"), so there the
 * language of the page decides, if the word could belong to it.
 */
export function detectLanguage(text: string, pageLanguage?: Language): Language {
  const result = detector.detect(text);
  const detected = LANGUAGES.find((language) => language === result.language);
  if (!detected) return pageLanguage ?? FALLBACK;
  if (!pageLanguage) return detected;

  const saysLittle = !result.isReliable() || !/\s/.test(text.trim());
  const scores = result.getScores();
  const couldBePage = (scores[pageLanguage] ?? 0) >= (scores[detected] ?? 0) * CLOSE_ENOUGH;
  return saysLittle && couldBePage ? pageLanguage : detected;
}
