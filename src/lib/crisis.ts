import type { Language } from "./language";

// "I can't go on vacation" and "me bateu uma saudade" are ordinary; "I can't go on" and
// "me bateu uma vez" are not. These cut the first kind out.
const NOT_AN_OUTING = String.raw`(?! (vacation|holidays?|(a|the|this|that|my) (\w+ )?(date|trip|holiday|vacation|mission))\b)`;
const NOT_A_FEELING = String.raw`(?! (um|uma|aquel[ea]|essa?|muita) (saudade|tristeza|desespero|ansiedade|ang[uú]stia|vontade|medo|des[aâ]nimo|solid[aã]o|d[uú]vida|cansa[cç]o|culpa))`;
const NOT_AN_OBJECT = String.raw`(?!(porta|janela|carro|moto|mesa|parede)(?!\p{L}))`;

// "I want to disappear for a few days" and "I could die of embarrassment" are figures of speech.
const NOT_A_BREAK = String.raw`(?! (por |s[oó] )?(uns|umas|alguns|algumas|um|uma) (dias?|tempo|horas?|semanas?|fim de semana|final de semana)(?!.{0,60}(sempre|nunca|da vida|n[aã]o voltar)))`;
const NOT_OF_SHAME = "(?! (of|from) (embarrassment|laughter|laughing|boredom|curiosity))";

const EN = [
  // Suicide and self-harm
  String.raw`suicid\w*`,
  String.raw`overdos\w*`,
  "(kill|hang)(ing)? my ?self",
  "end(ing)? (my (own )?life|it all)",
  "take my (own )?life",
  "(hurt|harm|cut)(ting|ing)? myself",
  "self[- ]harm",
  `(want to|wanna|wish to|going to|gonna) (die${NOT_OF_SHAME}|be dead(?! tired)|disappear|stop existing)`,
  "wish i (was|were) (dead|never born)",
  "wish i('d| had) never been born",
  "better off dead",
  `(don'?t|do not) (want to|wanna) (live|be alive|be here|wake up|exist|go on${NOT_AN_OUTING})`,
  `can(no|')?t go on${NOT_AN_OUTING}`,
  "no reason to live",
  "(not|isn'?t) worth living",
  "(a lot of|too many|all (of )?(my|the)|a bunch of) pills",
  String.raw`(saving|saved|hoarding|stockpiling) (up )?((my|the|some) )?pills`,
  "better off without me",
  "(sleep|asleep) and (never|not) wake up",
  "no point in (living|being here|being alive|going on)",
  "(started|been|back to) cutting again",
  "goodbye (note|letter)s?",
  "(jump|jumping|drive|driving) off (a|the) (bridge|building|roof|cliff)",
  "be a burden (anymore|any longer|much longer)",
  // Violence at home
  "(he|she|husband|wife|boyfriend|girlfriend|partner|(step)?(father|mother|dad|mom)|ex) (((is|keeps|has been) )?(hit|hits|hitting|beat|beats|beating)|punche[sd]|choke[sd]|strangle[sd]|abuse[sd]) (me|my (mom|mother|kids?|children|son|daughter|brother|sister))",
  "(raped|abused) me",
  "(was|been) raped",
  "going to kill me",
  "threaten(s|ed|ing)? to kill",
  "(hide|hiding|cover|covering)( up)? (the|my) bruises",
  "lock(s|ed) me in",
  "hands? (around|on|round) my (throat|neck)",
  "find me if i (ever )?(leave|left)",
  "touch(es|ed) me .{0,30}secret",
];

const PT = [
  // Suicide and self-harm
  String.raw`suic[ií]d\p{L}*`,
  "me matar",
  "(tirar|acabar com|(dar )?um fim (em|na|à)) (a )?(minha |pr[oó]pria |minha pr[oó]pria )vida",
  "acabar com tudo",
  "me (machucar|machuco|machucando|cortar|corto|cortei|cortado|cortando|ferir|enforcar)",
  "me jogar (d[ao]|na frente)",
  "nunca ter nascido",
  "tom(ar|ei) (muitos|v[aá]rios|todos os) (comprimidos|rem[eé]dios)",
  `(quero|queria|vou|vontade de|preferia) (morrer|(sumir|desaparecer)${NOT_A_BREAK}|n[aã]o existir)`,
  "(quero|queria|preferia) (estar|ter) mort[oa]",
  "rem[eé]dios? (para|pra) morrer",
  "n[aã]o (quero|aguento) mais (viver|existir|acordar|estar (aqui|viv[oa]))",
  "n[aã]o quero (viver|existir|acordar|estar viv[oa])",
  "sem motivo (para|pra) viver",
  "(n[aã]o (vejo|tem|h[aá]|encontro|acho)|sem|nenhum) (mais )?sentido em viver",
  "vida n[aã]o vale (mais )?a pena",
  "n[aã]o vale (mais )?a pena viver",
  "(ficaria|ficariam|estaria|estariam) (bem )?melhor sem mim",
  "cartas? de despedida",
  String.raw`dormir e (nunca (mais )?acordar|n[aã]o (mais )?acordar(?= mais| nunca|\s*([.,;!?]|$)))`,
  "n[aã]o vejo (mais )?(motivo|raz[aã]o) (para|pra) (viver|continuar (aqui|viv[oa]))",
  "juntando (comprimidos|rem[eé]dios)",
  "n[aã]o vou (mais )?ser (mais )?um peso",
  // Violence at home
  `me (bate|batia|bateu)${NOT_A_FEELING}`,
  "fui (estuprad|abusad|espancad)[oa]",
  "me (espanca|espancou|espancava|enforcou|agride|agrediu|estuprou|abusou|abusa|violentou)",
  `(ele|ela|marido|esposa|mulher|namorad[oa]|pai|m[aã]e|padrasto|madrasta|ex) (bate|batia|bateu) (em mim|na gente|n[ao]s? (minhas?|meus?) ${NOT_AN_OBJECT}\\p{L}+)`,
  "vai me matar",
  "me amea[cç]\\p{L}+ de morte",
  "(ele|ela|marido|namorad[oa]|ex) .{0,20}se eu (for embora|sair de casa|terminar|deixar ele|largar ele),? (ele |ela )?(acaba comigo|me mata)",
  "me tranc(a|ou|ava) (em casa|n[oa] (quarto|banheiro|casa))",
  "esconder (as |os |minhas |meus )?(marcas roxas|hematomas|roxos)",
  "(ele|marido|namorad[oa]|esposa|companheir[oa]) (.{0,40} )?n[aã]o me deixa sair de casa",
  "me for[cç](a|ou|ava) (a (transar|fazer sexo|ter rela[cç]\\p{L}+)|quando eu n[aã]o quero)",
  "(pai|padrasto|tio|primo|irm[aã]o|av[oô]) entra(va)? no meu quarto (de|[aà]) noite",
];

const SIGNS: Record<Language, RegExp> = {
  en: new RegExp(`\\b(${EN.join("|")})\\b`),
  pt: new RegExp(`(?<!\\p{L})(${PT.join("|")})(?!\\p{L})`, "u"),
};

/**
 * Plain word matching for messages that suggest danger. It backs up the AI's own judgment,
 * which is better at indirect wording but can be declined, time out or be wrong. Also runs in
 * the browser, so helplines appear even when the server cannot be reached. It prefers a false
 * alarm to a miss. Returns the language that matched, or null.
 */
export function findCrisisSigns(text: string): Language | null {
  // NFC, because some devices send "í" as two characters.
  const plain = text.normalize("NFC").toLowerCase().replaceAll("’", "'");
  if (SIGNS.pt.test(plain)) return "pt";
  return SIGNS.en.test(plain) ? "en" : null;
}
