import { COUNTRIES, type Country } from "./country";
import type { Language } from "./language";

/** Works for every country, so it is the answer when we do not know where someone is. */
export const HELPLINE_DIRECTORY = "https://findahelpline.com";

/** The day every number below was last compared with its source. */
export const CHECKED_ON = "2026-12-23";

interface Emergency {
  number: string;
  service?: "police" | "ambulance";
  source: string;
}

interface Line {
  /** "women": the service is for women; "violence": for anyone hurt at home. */
  kind: "talk" | "violence" | "women";
  number: string;
  /** Who answers, or the part of the country it is for. */
  name?: string;
  /** The number to press after calling. */
  option?: number;
  /** Text messages are answered at the same number. */
  text?: true;
  /** Open day and night. Left out when the source does not say so. */
  always?: true;
  source: string;
}

interface CountryHelp {
  emergency: Emergency[];
  lines: Line[];
}

const HELP: Record<Country, CountryHelp> = {
  AR: {
    emergency: [{ number: "911", source: "https://www.argentina.gob.ar/justicia/violencia-familiar-sexual" }],
    lines: [
      { kind: "talk", number: "0800 999 0091", always: true, source: "https://www.argentina.gob.ar/dispositivo-0800" },
      { kind: "violence", number: "144", always: true, source: "https://www.argentina.gob.ar/generos/linea-144" },
    ],
  },
  AU: {
    emergency: [{ number: "000", source: "https://www.1800respect.org.au/" }],
    lines: [
      { kind: "talk", number: "13 11 14", name: "Lifeline", always: true, source: "https://www.lifeline.org.au/" },
      { kind: "violence", number: "1800 737 732", name: "1800RESPECT", always: true, source: "https://www.1800respect.org.au/" },
    ],
  },
  BR: {
    emergency: [
      { number: "190", service: "police", source: "https://www.gov.br/mulheres/pt-br/ligue180" },
      { number: "192", service: "ambulance", source: "https://www.gov.br/saude/pt-br/composicao/saes/samu-192" },
    ],
    lines: [
      { kind: "talk", number: "188", name: "CVV", always: true, source: "https://cvv.org.br/" },
      { kind: "women", number: "180", always: true, source: "https://www.gov.br/mulheres/pt-br/ligue180" },
    ],
  },
  // Lines for violence at home differ by province.
  CA: {
    emergency: [{ number: "911", source: "https://www.canada.ca/en/public-health/services/mental-health-services/mental-health-get-help.html" }],
    lines: [{ kind: "talk", number: "988", text: true, always: true, source: "https://988.ca/" }],
  },
  CL: {
    emergency: [
      { number: "133", service: "police", source: "https://minmujeryeg.gob.cl/?p=44151" },
      { number: "131", service: "ambulance", source: "https://www.isl.gob.cl/wp-content/uploads/2026/01/5-FICHA-LI%CC%81NEAS-CONTACTOS-Y-SERVICIOS-DE-APOYO-EN-SALUD-MENTAL-EN-CHILE.pdf" },
    ],
    lines: [
      {
        kind: "talk",
        number: "*4141",
        always: true,
        source: "https://www.minsal.cl/ministerio-de-salud-anuncio-fono-4141-de-prevencion-del-suicidio/",
      },
      // Its own pages disagree about the hours.
      { kind: "women", number: "1455", source: "https://www.sernameg.gob.cl/sernameg-te-orienta/" },
    ],
  },
  CO: {
    emergency: [{ number: "123", source: "https://bogota.gov.co/mi-ciudad/salud/que-canales-de-atencion-hay-para-personas-con-depresion-en-bogota" }],
    lines: [
      {
        kind: "talk",
        number: "106",
        always: true,
        source: "https://minsalud.gov.co/salud/publica/salud-mental/Paginas/linea-106.aspx",
      },
      {
        kind: "women",
        number: "155",
        source: "https://www.policia.gov.co/noticia/trabajamos-por-los-derechos-mujer-linea-155-0",
      },
    ],
  },
  ES: {
    emergency: [{ number: "112", source: "https://www.sanidad.gob.es/linea024/home.htm" }],
    lines: [
      { kind: "talk", number: "024", always: true, source: "https://www.sanidad.gob.es/linea024/home.htm" },
      {
        kind: "women",
        number: "016",
        always: true,
        source: "https://violenciagenero.igualdad.gob.es/informacion-3/recursos/telefono016/",
      },
    ],
  },
  GB: {
    emergency: [{ number: "999", source: "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/behaviours/help-for-suicidal-thoughts/" }],
    lines: [
      {
        kind: "talk",
        number: "116 123",
        name: "Samaritans",
        always: true,
        source: "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/behaviours/help-for-suicidal-thoughts/",
      },
      ...[
        { number: "0808 2000 247", name: "England" },
        { number: "0800 027 1234", name: "Scotland" },
        { number: "0808 80 10 800", name: "Wales" },
        { number: "0808 802 1414", name: "Northern Ireland" },
      ].map((line) => ({
        ...line,
        kind: "violence" as const,
        source: "https://www.gov.uk/guidance/domestic-abuse-how-to-get-help",
      })),
    ],
  },
  IE: {
    emergency: [{ number: "112", source: "https://www2.hse.ie/coping-with-difficult-situations/suicide" }],
    lines: [
      {
        kind: "talk",
        number: "116 123",
        name: "Samaritans",
        always: true,
        source: "https://www.samaritans.org/ireland/how-we-can-help/contact-samaritan/",
      },
      { kind: "women", number: "1800 341 900", name: "Women's Aid", always: true, source: "https://www.womensaid.ie/" },
    ],
  },
  MX: {
    emergency: [{ number: "911", source: "https://www.gob.mx/911" }],
    lines: [
      {
        kind: "talk",
        number: "800 911 2000",
        name: "Línea de la Vida",
        always: true,
        source: "https://www.gob.mx/conasama/articulos/linea-de-la-vida-800-911-2000",
      },
      {
        kind: "women",
        number: "079",
        option: 1,
        always: true,
        source:
          "https://www.gob.mx/mujeres/prensa/con-centros-de-justicia-linea-079-y-centros-libre-la-secretaria-de-las-mujeres-garantiza-atencion-permanente-a-victimas-de-violencia-de-genero",
      },
    ],
  },
  NZ: {
    emergency: [{ number: "111", source: "https://www.police.govt.nz/call-111" }],
    lines: [
      { kind: "talk", number: "1737", text: true, always: true, source: "https://mentalhealth.org.nz/helplines" },
      // The official pages do not give its hours clearly.
      { kind: "violence", number: "0800 456 450", source: "https://mentalhealth.org.nz/helplines" },
    ],
  },
  PE: {
    emergency: [
      { number: "105", service: "police", source: "https://www.gob.pe/547" },
      { number: "106", service: "ambulance", source: "https://www.gob.pe/547" },
    ],
    lines: [
      {
        kind: "talk",
        number: "113",
        option: 5,
        always: true,
        source: "https://www.gob.pe/555-linea-113-salud-recibir-orientacion-e-informacion-en-salud",
      },
      { kind: "violence", number: "100", always: true, source: "https://www.gob.pe/479-linea-100" },
    ],
  },
  PT: {
    emergency: [{ number: "112", source: "https://www.gov.pt/guias/contactos-de-emergencia-em-portugal" }],
    lines: [
      {
        kind: "talk",
        number: "1411",
        always: true,
        source:
          "https://portugal.gov.pt/gc25/comunicacao/noticias/nova-linha-de-prevencao-do-suicidio-entra-em-funcionamento",
      },
      {
        kind: "violence",
        number: "800 202 148",
        always: true,
        source:
          "https://www.cig.gov.pt/area-portal-da-violencia/portal-violencia-domestica/servico-de-informacao-as-vitimas-de-violencia-domestica/",
      },
    ],
  },
  US: {
    emergency: [{ number: "911", source: "https://www.911.gov/calling-911/frequently-asked-questions/" }],
    lines: [
      { kind: "talk", number: "988", text: true, always: true, source: "https://988lifeline.org/" },
      { kind: "violence", number: "800 799 7233", always: true, source: "https://www.thehotline.org/" },
    ],
  },
};

interface Words {
  title: string;
  body: string;
  /** For someone whose country has no list here. */
  localEmergency: string;
  directory: string;
  country: string;
  otherCountry: string;
  kinds: Record<Line["kind"] | "emergency", string>;
  services: Record<NonNullable<Emergency["service"]>, string>;
  call: string;
  callOrText: string;
  option: string;
  always: string;
}

/** Fixed text on purpose: nothing here is ever written by the AI. */
export const HELP_WORDS: Record<Language, Words> = {
  en: {
    title: "You deserve help from a person right now",
    body: "If you might hurt yourself, or someone is hurting you, please contact someone now.",
    localEmergency: "In immediate danger, call your local emergency number.",
    directory: "Find a helpline in another country",
    country: "Numbers for",
    otherCountry: "Another country",
    kinds: {
      emergency: "Immediate danger",
      talk: "To talk to someone",
      violence: "Violence at home",
      women: "Violence against women",
    },
    services: { police: "police", ambulance: "ambulance" },
    call: "call",
    callOrText: "call or text",
    option: "option",
    always: "any time",
  },
  pt: {
    title: "Você merece a ajuda de uma pessoa agora",
    body: "Se você pensa em se machucar, ou se alguém está machucando você, fale com alguém agora.",
    localEmergency: "Em perigo imediato, ligue para o número de emergência do lugar onde você está.",
    directory: "Encontre ajuda em outro país",
    country: "Telefones de",
    otherCountry: "Outro país",
    kinds: {
      emergency: "Perigo imediato",
      talk: "Para conversar com alguém",
      violence: "Violência em casa",
      women: "Violência contra a mulher",
    },
    services: { police: "polícia", ambulance: "ambulância" },
    call: "ligue",
    callOrText: "ligue ou mande mensagem para",
    option: "opção",
    always: "a qualquer hora",
  },
  es: {
    title: "Mereces la ayuda de una persona ahora",
    body: "Si piensas en hacerte daño, o si alguien te está haciendo daño, habla con alguien ahora.",
    localEmergency: "En peligro inmediato, llama al número de emergencias del lugar donde estás.",
    directory: "Encuentra ayuda en otro país",
    country: "Teléfonos de",
    otherCountry: "Otro país",
    kinds: {
      emergency: "Peligro inmediato",
      talk: "Para hablar con alguien",
      violence: "Violencia en casa",
      women: "Violencia contra la mujer",
    },
    services: { police: "policía", ambulance: "ambulancia" },
    call: "llama al",
    callOrText: "llama o escribe al",
    option: "opción",
    always: "a cualquier hora",
  },
};

export interface HelpItem {
  /** What it is for and what to do: "To talk to someone: call or text". */
  before: string;
  number: string;
  /** Who answers and when: " (CVV), any time". */
  after: string;
}

/** Every number for a country, ready to show, the most urgent first. */
export function helpItems(country: Country, language: Language): HelpItem[] {
  const words = HELP_WORDS[language];
  const { emergency, lines } = HELP[country];
  return [
    ...emergency.map(({ number, service }) => ({
      before: `${words.kinds.emergency}: ${words.call}`,
      number,
      after: service ? ` (${words.services[service]})` : "",
    })),
    ...lines.map((line) => {
      // On 988, Spanish is a menu option. In Canada there is none.
      const option = country === "US" && line.number === "988" && language === "es" ? 2 : line.option;
      return {
        before: `${words.kinds[line.kind]}: ${line.text ? words.callOrText : words.call}`,
        number: line.number,
        after: [
          option === undefined ? "" : `, ${words.option} ${option}`,
          line.name ? ` (${line.name})` : "",
          line.always ? `, ${words.always}` : "",
        ].join(""),
      };
    }),
  ];
}

/** Where each number was checked. */
export function helpSources(country: Country): string[] {
  const { emergency, lines } = HELP[country];
  return [...emergency, ...lines].map(({ source }) => source);
}

/** Countries by name, in the reader's language and alphabet order. */
export function countryNames(language: Language): { country: Country; name: string }[] {
  const names = new Intl.DisplayNames(language, { type: "region" });
  return COUNTRIES.map((country) => ({ country, name: names.of(country) ?? country })).sort((a, b) =>
    a.name.localeCompare(b.name, language),
  );
}
