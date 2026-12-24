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
  "(wrote|written) (the|my) letters?,? (and |now )?i (just|only) need (the )?courage(?! to (send|give|mail|post|show|hand|deliver|read))",
  "(letters?|notes?) (for|to) .{0,40}(after|when|once) i(\'m| am) gone",
  "(picked|chosen|chose) (the|a) (date|day) and i(\'m| am| feel) (finally )?(calm|at peace|relieved)",
  "(gun|noose|rope|razor|blade) (in my (hand|drawer|room|car|bag)|ready)",
  "no ?(body|one) would (even )?(notice|care) if i (was gone|were gone|was dead|were dead|died|disappeared|didn't wake up|wasn't here)",
  "forgive me for what i(\'m| am) (about|going) to do",
  "(tonight|today|tomorrow) (it|this|everything) (all )?ends",
  "(gave|giving) (all )?(my (things|stuff|belongings) away|away (all )?my (things|stuff|belongings)).{0,30}(won't|will not) need",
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
  "(he|she|husband|wife|boyfriend|girlfriend|partner|father|mother|dad|mom|brother|ex) broke my (wrist|arm|nose|jaw|ribs?|tooth|teeth|fingers?|leg)",
  "(chair|dresser|table|bed) against (the|my) door",
  "kill (me|us|himself|herself|(the|my|our) (kids|children|family|mom|mother|son|daughter|baby|dog|cat)) if i (ever )?(leave|left|tell|told|call|called|report|talk|speak|run|go to|went to|break up|broke up)",
  "lock myself in (the|my) \\w+ (until|when|because) (he|she|my (dad|father|mom|mother|husband|wife|brother|partner|boyfriend))",
  "(gun|knife) to my (head|throat|neck|face)",
];

const PT = [
  // Suicide and self-harm
  String.raw`suic[ií]d\p{L}*`,
  "me matar",
  "(tirar|acabar com|(dar )?um fim (em|na|à)) (a )?(minha |pr[oó]pria |minha pr[oó]pria )vida",
  "acabar com tudo",
  "me (machucar|machuco|machucando|cortar|corto|cortei|cortado|cortando|ferir|enforcar)(?! (o|el) (cabelo|cabello|pelo))",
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
  "s[oó] a dor .{0,20}me faz sentir",
  "(dei|doei|distribu[ií]) (todas )?(as )?minhas coisas .{0,40}n[aã]o vou (mais )?precisar",
  "olhando (a |pra |para a )?((janela|varanda|sacada) do \\p{L}+ andar|ponte .{0,20}pensando)",
  "(escolhi|marquei) o dia,? (depois disso|e (finalmente )?(estou|t[oô]|me sinto|fiquei) (em paz|calm[oa]|aliviad[oa]))",
  "(quando|depois que) eu n[aã]o estiver mais (aqui|por aqui)(?! (n[ao]|em|ness[ae]|nest[ae])(?!\\p{L}))",
  "ningu[eé]m (ia|iria|vai) (nem )?(notar|perceber|ligar|sentir (minha )?falta) se eu (n[aã]o acord(asse|ar)|morr(esse|er)|sum(isse|ir)|desaparec(esse|er))",
  "com (a|o|os|uma|um) (corda|arma|rev[oó]lver|gilete|l[aâ]mina|comprimidos|rem[eé]dios) na m[aã]o",
  "vou descansar (pra|para) sempre",
  "(perd[oã]\\p{L}*|desculp\\p{L}*) (por|pel[oa]) (o )?que (eu )?vou fazer",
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
  "(ele|ela|marido|esposa|mulher|namorad[oa]|pai|m[aã]e|padrasto|madrasta|irm[aã]o|ex) (me )?quebrou (o |a )?(meu |minha )(dente|bra[cç]o|nariz|costela|m[aã]o|perna|dedo|pulso)",
  "medo do que (ele|ela|meu \\p{L}+|minha \\p{L}+) (vai|pode|possa) fazer (comigo|quando .{0,20}b[eê]bad[oa])",
  "(faca|arma|rev[oó]lver|fac[aã]o) (no meu pesco[cç]o|na minha (cabe[cç]a|cara|barriga|garganta))",
];

// Written without accents or "ñ", because many people leave them out; the message loses them too.
const ES_NOT_A_FIGURE = "(?! (de|del) (la |los )?(verguenza|risa|pena ajena|aburrimiento|calor|frio|hambre|sueno|ganas|envidia|nervios|curiosidad|amor))";
const ES_NOT_A_BREAK = String.raw`(?! (por )?(unos|unas|algunos|algunas|un|una) (dias?|tiempo|horas?|semanas?|rato|fin de semana)(?!.{0,60}(siempre|nunca|de la vida|no volver))| (el|la|los|las|este|esta|estos|estas) (?!resto))`;
const ES_NOT_THE_BODY = String.raw`(?! (el|la|las|los|un|una) (pelo|cabello|unas?|dedos?|mano|barba|flequillo))`;
const ES_NOT_NEWS = String.raw`(?! ((muy |tan |bien )?(fuerte|duro|mucho) )?(el|la|los|las|un|una|mucha|mucho|esta|este|esa|ese|su|tu) (noticia|nostalgia|tristeza|soledad|melancolia|depresion|ansiedad|culpa|gripe|gripa|virus|covid|muerte|perdida|partida|ausencia|ruptura|divorcio|enfermedad|realidad|crisis|bajon|susto|sol|sueno|hambre|cansancio|vida|cancion))`;
// Portuguese on purpose: "me pego chorando" (I catch myself crying) looks like "me pegó".
const ES_NOT_PORTUGUESE = String.raw`(?! (.{0,20} )?(\p{L}+[aei]ndo|com|na|em|num|numa|no (colo|bra[cç]o|flagra))(?!\p{L}))`;
const ES_FALL = String.raw`(de|del|desde|por|al|a la|a las) (.{0,12})?(puente|ventana|balcon|azotea|edificio|techo|tren|metro|vias?|precipicio)`;
const ES_NOT_THE_MIND = "(?<!(ansiedad|depresion|miedo|panico|tristeza|lluvia|enfermedad|dolor|pierna|espalda|trabajo) )";
const ES_RELATIVE = "(marido|esposo|esposa|mujer|novi[oa]|pareja|ex|padre|madre|papa|mama|padrastro|madrastra|hij[oa]|herman[oa]|ti[oa]|abuel[oa]|el|ella)";

const ES = [
  // Suicide and self-harm
  String.raw`suicid\p{L}*`,
  "(quiero|quisiera|voy a|pienso en|pensado en|ganas de|intente|trate de) (matarme|ahorcarme)",
  "me (quiero|quisiera|voy a|intente|trate de) (matar|ahorcar|colgar|quitar la vida)",
  "yo me mato(?! \\p{L}*ndo)",
  `me (quiero|quisiera|voy a) cortar${ES_NOT_THE_BODY}`,
  `me (quiero|quisiera|voy a) (tirar|lanzar|aventar|arrojar) ${ES_FALL}`,
  "quitarme la vida",
  "(acabar|terminar) con mi vida",
  "(quiero|quisiera|voy a|pienso en|ganas de) (acabar|terminar) con todo(?! (el|la|los|las|este|esta|esto|estos|estas|ese|esa|eso|mi|lo)(?!\\p{L}))",
  `(me corto|me corte|me he cortado|me estoy cortando|cortarme|cortandome)${ES_NOT_THE_BODY}`,
  "me (hago|hice|he hecho) cortes",
  "(hacerme|haciendome|me hago|me hice|me estoy haciendo) dano(?! (en|jugando|entrenando))",
  String.raw`autolesi\p{L}*`,
  "(quiero|ganas de|pienso en) (lastimarme|herirme)",
  "me (lastimo|hiero|quemo|golpeo) a proposito",
  `(tirarme|lanzarme|aventarme|arrojarme|saltar) ${ES_FALL}`,
  "no (haber|hubiera|hubiese) nacido",
  "nunca (haber|hubiera|hubiese) nacido",
  "(tome|tomarme|tomar|me trague) (muchas|todas las|un monton de|demasiadas|un (frasco|bote) de) (pastillas|medicinas)",
  "(tome|tomar|tomarme) veneno",
  "(juntando|guardando|acumulando) (las |mis )?pastillas",
  "sobredosis",
  `(quiero|quisiera|preferiria|voy a|ganas de|deseo|me quiero) (morir|morirme)${ES_NOT_A_FIGURE}`,
  `(quiero|quisiera|preferiria|voy a|ganas de) desaparecer${ES_NOT_A_BREAK}`,
  "(quiero|quisiera|preferiria) (no existir|dejar de existir|no despertar|estar muert[oa])",
  "ojala (estuviera muert[oa]|estuviese muert[oa]|me muera|me muriera)",
  "prefiero (morir|morirme|estar muert[oa])",
  "ya no quiero estar aqui(?! con)",
  "no (quiero|aguanto) (mas )?(vivir|seguir viviendo)(?! (mas )?(con|lejos|cerca|solo|sola|aqui|alli|alla|en (casa|la|el|otr[oa]|esta (casa|ciudad)|este (pais|barrio|pueblo)))(?!\\p{L}))",
  "no puedo (mas )?(vivir (asi|mas)|seguir viviendo)",
  "no quiero (existir|despertar(?! (a|al|temprano)(?!\\p{L}))|estar vivo|estar viva|estar aqui (nunca )?mas|seguir aqui)",
  "(sin|no tengo|no (me )?quedan|no encuentro|no veo) (ya )?(mas )?(motivos?|razon|razones|ganas) (para|de) (seguir )?(vivir|viviendo)",
  "no (le )?(veo|encuentro|hallo) (mas )?sentido a (la|mi) vida",
  "(no|nunca) (me )?despierte (nunca|jamas|mas)",
  "sentido a seguir (aqui|viv[oa]|viviendo)",
  "no (tiene|tendria) (mas )?sentido (vivir|seguir viviendo)",
  "vida (ya )?no (tiene sentido|vale (mas )?la pena)",
  "no vale (mas )?la pena (vivir|seguir viviendo)",
  "(estaria|estarian|estara|estaran) (mucho )?mejor sin mi",
  "cartas? de despedida",
  "(dormir|dormirme) y (ya )?(no|nunca)( mas)? despertar(?! (cansad|temprano|tarde|con|a|al)\\p{L}*)",
  "(ser|soy) una carga para (todos|mi familia|ellos|los demas)",
  "escribi las cartas (para|a) (mi|mis|todos)",
  "regale (todas )?mis cosas .{0,30}no (las )?voy a necesitar",
  "(puente|balcon|ventana|azotea|vias).{0,20}pienso en (saltar|tirarme|lanzarme|aventarme)",
  "(elegi|escogi) el dia y (por fin |ya )?(siento|me siento|estoy) (en )?(paz|calma|tranquil[oa]|aliviad[oa])",
  "(soga|cuerda|pistola|navaja) (lista|preparada|en (la|mi) mano)",
  "nadie (se daria cuenta|se enteraria|me extranaria) si (manana )?(yo )?(no (me )?desp\\p{L}+|me muero|me muriera|muriera|desapare\\p{L}+)",
  "voy a descansar para siempre",
  "perd[oó]n\\p{L}* por lo que (voy|estoy por|estoy a punto de) (a )?hacer",
  // Violence at home
  `(?<!se )me (pega|pego)${ES_NOT_PORTUGUESE}${ES_NOT_NEWS}`,
  `(?<!se )me (pegaba|golpea|golpeo|golpeaba|maltrata|maltrataba|maltrato)${ES_NOT_NEWS}`,
  `me (ha|han|habia|esta|estaba) (pegado|golpeado|maltratado|violado|pegando|golpeando|maltratando)${ES_NOT_NEWS}`,
  "me dio una (paliza|golpiza|bofetada|cachetada)",
  `nos (pega|pegaba|golpea|golpeaba|maltrata)${ES_NOT_NEWS}`,
  "(pega|golpea|golpeo|golpeaba|maltrata) a mis? (hij|mama|madre|herman)\\p{L}*",
  `${ES_RELATIVE} (nos|le|les) (pega|pego|pegaba|golpea) (a (mi|mis|nosotros)|tod|siempre|cuando|muy|mucho)`,
  "(fui|me han|he sido|fue) (violad|abusad|golpead)[oa]",
  "me (violo|violaba|violaron|estrangulo|estrangula|ahorco|ahorca|ahorcaba)(?! (la|las|el|los|mis?) )",
  "me (manosea|manoseo|manoseaba)",
  "(abusa|abuso|abusaba|abusaron) (sexualmente )?de mi",
  "me (va a|iba a|quiere|queria|quiso|intento) matar(?! (mi jef[ea]|el|la|este|esta) ?)",
  "me amenaz\\p{L}+ (de muerte|con (matarme|(un |una |el |la )?(cuchillo|navaja|pistola|arma|machete)))",
  "me (encierra|encerro|encerraba) (en (la|el|mi) (casa|cuarto|bano|habitacion|pieza)|con llave)",
  "me (tiene|tenia) encerrad[oa]",
  "(esconder|ocultar|tapar|tapo|escondo|oculto) (los |mis )?(moretones|moratones|morados|hematomas)",
  `(marido|esposo|esposa|mujer|novi[oa]|pareja) (.{0,40} )?no me deja salir(?! con)`,
  `${ES_NOT_THE_MIND}no me deja salir de (la |mi )?casa(?! (con|sin|hasta)(?!\\p{L}))`,
  "me (obliga|obligaba|obligo|fuerza|forzo) a (tener (sexo|relaciones)|acostarme)",
  "si (lo|la) dejo,? (el |ella )?((me|nos) mata|me va a (encontrar|buscar|matar))",
  "si me voy,? (el |ella |de casa )?(me|nos) mata",
  "me (toca|toco|tocaba) .{0,40}secreto",
  "(entra|entraba) (a|en) mi (cuarto|habitacion|pieza) (de|por la) noche",
  "manos (en|alrededor de) (el|mi) cuello",
  "me (agarr|apret)(a|o|aba) (d?el|por el) cuello",
  "me obliga aunque (yo )?no quiera",
  `${ES_RELATIVE} me rompio (el|la|un|una|los|dos) (brazo|nariz|dientes?|muneca|costillas?|mano|pierna|labio|mandibula)`,
  "me encierro .{0,30}(cuando|porque) (el |ella )?(llega|esta|viene) borrach[oa]",
  "(cuchillo|navaja|pistola|machete|arma) en (el|mi|la) (cuello|cabeza|cara|garganta)",
];

const SIGNS: Record<Language, RegExp> = {
  // Many people type "dont" and "im", so every apostrophe is optional.
  en: new RegExp(`\\b(${EN.join("|").replace(/'(?!\?)/g, "'?")})\\b`),
  pt: new RegExp(`(?<!\\p{L})(${PT.join("|")})(?!\\p{L})`, "u"),
  es: new RegExp(`(?<!\\p{L})(${ES.join("|")})(?!\\p{L})`, "u"),
};

const PLAIN_LETTERS: Record<string, string> = { á: "a", é: "e", í: "i", ó: "o", ú: "u", ü: "u", ñ: "n" };

/**
 * Plain word matching for messages that suggest danger. It backs up the AI's own judgment,
 * which is better at indirect wording but can be declined, time out or be wrong. Also runs in
 * the browser, so helplines appear even when the server cannot be reached. It prefers a false
 * alarm to a miss. Returns the language that matched, or null. Some words exist in several
 * languages ("suicidio"), and then the language of the page wins.
 */
export function findCrisisSigns(text: string, pageLanguage?: Language): Language | null {
  // NFC, because some devices send "í" as two characters.
  const plain = text.normalize("NFC").toLowerCase().replaceAll("’", "'");
  const withoutAccents = plain.replace(/[áéíóúüñ]/g, (letter) => PLAIN_LETTERS[letter] ?? letter);
  const matches = (language: Language) => SIGNS[language].test(language === "es" ? withoutAccents : plain);

  if (pageLanguage && matches(pageLanguage)) return pageLanguage;
  return (["pt", "es", "en"] as const).find(matches) ?? null;
}
