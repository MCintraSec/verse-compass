import type { DayPart } from "../scenes/names";
import type { Language } from "./language";

/** Every word of the page except the helplines, which have their own file. */
export interface SiteText {
  /** The language's own name, for the menu. */
  name: string;
  description: string;
  languageMenu: string;
  switchTheme: string;
  greetings: Record<DayPart, string>;
  question: string;
  hint: string;
  find: string;
  finding: string;
  charactersLeft: (left: number) => string;
  examplesLabel: string;
  examples: string[];
  searching: string;
  answerLabel: string;
  verses: (count: number) => string;
  aiNote: string;
  copy: string;
  copied: string;
  copyFailed: string;
  askAgain: string;
  noVerse: string;
  declined: string;
  offline: string;
  broken: string;
  slow: string;
  tooManySearches: (waitSeconds: number) => string;
  sources: string;
  danger: string;
  dangerLink: string;
  privacy: string;
  code: string;
  pauseSky: string;
  playSky: string;
}

const MINUTE_SECONDS = 60;
const HOUR_SECONDS = 3600;

/** Only a daily limit makes anyone wait more than a minute. */
function limitMessage(wait: number, soon: string, today: (time: string) => string, units: [string, string]): string {
  if (wait <= MINUTE_SECONDS) return soon;
  const [minutes, hours] = units;
  return today(
    wait > HOUR_SECONDS
      ? `${Math.ceil(wait / HOUR_SECONDS)} ${hours}`
      : `${Math.ceil(wait / MINUTE_SECONDS)} ${minutes}`,
  );
}

export const SITE_TEXT: Record<Language, SiteText> = {
  en: {
    name: "English",
    description: "Say what you are going through and find real Bible verses that speak to it.",
    languageMenu: "Language",
    switchTheme: "Switch between light and dark",
    greetings: { lateNight: "Still awake?", morning: "Good morning.", afternoon: "Good afternoon.", evening: "Good evening." },
    question: "What are you going through?",
    hint: "Write it the way you would tell a friend.",
    find: "Find verses",
    finding: "Finding verses…",
    charactersLeft: (left) => `${left} characters left`,
    examplesLabel: "Examples",
    examples: ["I'm afraid of losing my job", "How do I forgive someone who hurt me?", "I miss my father so much"],
    searching: "Reading through the Bible for you. This takes a few seconds.",
    answerLabel: "Answer",
    verses: (count) => (count === 1 ? "A verse for this" : "Verses for this"),
    aiNote: "AI note",
    copy: "Copy verse",
    copied: "Copied",
    copyFailed: "Could not copy",
    askAgain: "Ask something else",
    noVerse:
      "No verse we found truly fits what you wrote, and we would rather say so than stretch one. Try describing how you feel or what is happening in other words.",
    declined: "The AI that chooses the verses declined to answer this one. Try writing it in another way.",
    offline: "Could not reach the site. Check your connection and try again.",
    broken: "The search is not working right now. Try again in a minute.",
    slow: "The search took too long. Try again in a minute.",
    tooManySearches: (wait) =>
      limitMessage(
        wait,
        "Too many searches for now. Wait a minute and try again.",
        (time) => `Today's searches are used up. Try again in ${time}.`,
        ["minutes", "hours"],
      ),
    sources:
      "Every verse is copied word for word from the World English Bible, the Bíblia Portuguesa Mundial or the Santa Biblia libre para el mundo, all in the public domain. AI only chooses them and explains why they may fit.",
    danger:
      "In danger, or thinking of hurting yourself? Call 988 in the United States or 188 (CVV) in Brazil.",
    dangerLink: "Find a helpline near you",
    privacy:
      "What you write is sent to Claude, an AI by Anthropic, to choose the verses. This site does not save it. Anthropic normally keeps it for 30 days.",
    code: "See how it works on GitHub",
    pauseSky: "Stop the moving background",
    playSky: "Move the background again",
  },
  pt: {
    name: "Português",
    description: "Conte pelo que você está passando e encontre versículos reais da Bíblia que falam disso.",
    languageMenu: "Idioma",
    switchTheme: "Trocar entre claro e escuro",
    greetings: { lateNight: "Boa madrugada.", morning: "Bom dia.", afternoon: "Boa tarde.", evening: "Boa noite." },
    question: "Pelo que você está passando?",
    hint: "Escreva como contaria a um amigo.",
    find: "Encontrar versículos",
    finding: "Procurando versículos…",
    charactersLeft: (left) => `Restam ${left} caracteres`,
    examplesLabel: "Exemplos",
    examples: [
      "Estou com medo de perder meu emprego",
      "Como perdoo alguém que me machucou?",
      "Sinto muita falta do meu pai",
    ],
    searching: "Procurando na Bíblia para você. Leva alguns segundos.",
    answerLabel: "Resposta",
    verses: (count) => (count === 1 ? "Um versículo para isso" : "Versículos para isso"),
    aiNote: "Nota da IA",
    copy: "Copiar versículo",
    copied: "Copiado",
    copyFailed: "Não foi possível copiar",
    askAgain: "Perguntar outra coisa",
    noVerse:
      "Nenhum versículo que encontramos combina de verdade com o que você escreveu, e preferimos dizer isso a forçar um. Tente contar com outras palavras como você se sente ou o que está acontecendo.",
    declined: "A IA que escolhe os versículos preferiu não responder a esta mensagem. Tente escrever de outro jeito.",
    offline: "Não foi possível falar com o site. Confira sua conexão e tente de novo.",
    broken: "A busca não está funcionando agora. Tente de novo em um minuto.",
    slow: "A busca demorou demais. Tente de novo em um minuto.",
    tooManySearches: (wait) =>
      limitMessage(
        wait,
        "Muitas buscas seguidas. Espere um minuto e tente de novo.",
        (time) => `As buscas de hoje acabaram. Tente de novo em ${time}.`,
        ["minutos", "horas"],
      ),
    sources:
      "Cada versículo é copiado, palavra por palavra, da World English Bible, da Bíblia Portuguesa Mundial ou da Santa Biblia libre para el mundo, todas em domínio público. A IA só escolhe e explica por que podem ajudar.",
    danger:
      "Em perigo, ou pensando em se machucar? Ligue 188 (CVV) no Brasil ou 988 nos Estados Unidos.",
    dangerLink: "Encontre ajuda perto de você",
    privacy:
      "O que você escreve é enviado ao Claude, uma IA da Anthropic, para escolher os versículos. Este site não guarda nada disso. A Anthropic normalmente guarda por 30 dias.",
    code: "Veja como funciona no GitHub",
    pauseSky: "Parar o movimento do fundo",
    playSky: "Voltar o movimento do fundo",
  },
  es: {
    name: "Español",
    description: "Cuenta lo que estás viviendo y encuentra versículos reales de la Biblia que hablan de eso.",
    languageMenu: "Idioma",
    switchTheme: "Cambiar entre claro y oscuro",
    greetings: { lateNight: "¿Aún sin dormir?", morning: "Buenos días.", afternoon: "Buenas tardes.", evening: "Buenas noches." },
    question: "¿Qué estás viviendo?",
    hint: "Escríbelo como se lo contarías a un amigo.",
    find: "Buscar versículos",
    finding: "Buscando versículos…",
    charactersLeft: (left) => `Quedan ${left} caracteres`,
    examplesLabel: "Ejemplos",
    examples: [
      "Tengo miedo de perder mi trabajo",
      "¿Cómo perdono a quien me hizo daño?",
      "Extraño mucho a mi padre",
    ],
    searching: "Buscando en la Biblia para ti. Tarda unos segundos.",
    answerLabel: "Respuesta",
    verses: (count) => (count === 1 ? "Un versículo para esto" : "Versículos para esto"),
    aiNote: "Nota de la IA",
    copy: "Copiar versículo",
    copied: "Copiado",
    copyFailed: "No se pudo copiar",
    askAgain: "Preguntar otra cosa",
    noVerse:
      "Ningún versículo de los que encontramos encaja de verdad con lo que escribiste, y preferimos decirlo antes que forzar uno. Prueba a contar con otras palabras cómo te sientes o qué está pasando.",
    declined: "La IA que elige los versículos prefirió no responder a este mensaje. Prueba a escribirlo de otra manera.",
    offline: "No se pudo conectar con el sitio. Revisa tu conexión e inténtalo de nuevo.",
    broken: "La búsqueda no funciona en este momento. Inténtalo de nuevo en un minuto.",
    slow: "La búsqueda tardó demasiado. Inténtalo de nuevo en un minuto.",
    tooManySearches: (wait) =>
      limitMessage(
        wait,
        "Demasiadas búsquedas seguidas. Espera un minuto e inténtalo de nuevo.",
        (time) => `Se acabaron las búsquedas de hoy. Inténtalo de nuevo en ${time}.`,
        ["minutos", "horas"],
      ),
    sources:
      "Cada versículo se copia, palabra por palabra, de la World English Bible, la Bíblia Portuguesa Mundial o la Santa Biblia libre para el mundo, todas de dominio público. La IA solo los elige y explica por qué pueden ayudar.",
    danger:
      "¿Estás en peligro o piensas en hacerte daño? Llama al 024 en España, al 800\u00a0911\u00a02000 en México o al 988 en Estados Unidos.",
    dangerLink: "Encuentra ayuda cerca de ti",
    privacy:
      "Lo que escribes se envía a Claude, una IA de Anthropic, para elegir los versículos. Este sitio no guarda nada. Anthropic normalmente lo guarda durante 30 días.",
    code: "Mira cómo funciona en GitHub",
    pauseSky: "Detener el movimiento del fondo",
    playSky: "Volver a mover el fondo",
  },
};

export const SITE_LANGUAGES = Object.keys(SITE_TEXT) as Language[];

const EXAMPLES = new Set(SITE_LANGUAGES.flatMap((language) => SITE_TEXT[language].examples));

/** The examples have ready answers, so they skip the limits and the check against bots. */
export function isExample(question: string): boolean {
  return EXAMPLES.has(question);
}
