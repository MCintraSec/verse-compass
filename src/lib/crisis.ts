import type { Language } from "./language";

const SIGNS: Record<Language, RegExp> = {
  en: /\b(suicid\w*|kill(ing)? myself|end(ing)? (my life|it all)|take my (own )?life|(hurt|harm|cut)(ting|ing)? myself|self[- ]harm|(want|wish|going) to die|wish i (was|were) dead|better off dead|(don'?t|do not) want to (live|be alive|be here|wake up)|no reason to live|(he|she|husband|wife|boyfriend|girlfriend|partner|father|mother|dad|mom) (hits|beats|is hitting|is beating|abuses) me|(raped|abused) me|going to kill me)\b/,
  pt: /(?<!\p{L})(suic[ií]d\p{L}*|me matar|tirar (a )?minha (pr[oó]pria )?vida|acabar com (a )?minha vida|acabar com tudo|me (machucar|cortar|ferir)|(quero|queria|vou|vontade de) (morrer|sumir)|n[aã]o (quero|aguento) mais viver|n[aã]o quero (mais )?(viver|acordar|estar viv[oa])|sem motivo (para|pra) viver|me (bate|bateu|espanca|espancou|estuprou|abusou|abusa|violentou)|vai me matar)(?!\p{L})/u,
};

/**
 * Plain word matching for messages that suggest danger. It backs up the AI's own judgment,
 * which is better at indirect wording but can be declined, time out or be wrong. Also runs in
 * the browser, so helplines appear even when the server cannot be reached. It prefers a false
 * alarm to a miss. Returns the language that matched, or null.
 */
export function findCrisisSigns(text: string): Language | null {
  const plain = text.toLowerCase().replaceAll("’", "'");
  if (SIGNS.pt.test(plain)) return "pt";
  return SIGNS.en.test(plain) ? "en" : null;
}
