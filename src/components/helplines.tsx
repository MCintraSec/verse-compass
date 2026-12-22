import type { Language } from "../lib/language";

/** Fixed text on purpose: nothing here is ever written by the AI. */
const CONTENT: Record<Language, { title: string; body: string; lines: string[]; elsewhere: string }> = {
  en: {
    title: "You deserve help from a person right now",
    body: "If you might hurt yourself, or someone is hurting you, please contact someone now. In immediate danger, call your local emergency number.",
    lines: ["United States: call or text 988, any time", "Brazil: call 188 (CVV), any time"],
    elsewhere: "Find a helpline in another country",
  },
  pt: {
    title: "Você merece a ajuda de uma pessoa agora",
    body: "Se você pensa em se machucar, ou se alguém está machucando você, fale com alguém agora. Em perigo imediato, ligue 190 (polícia) ou 192 (SAMU) no Brasil.",
    lines: ["Brasil: ligue 188 (CVV), a qualquer hora", "Violência contra a mulher no Brasil: ligue 180"],
    elsewhere: "Encontre ajuda em outro país",
  },
  es: {
    title: "Mereces la ayuda de una persona ahora",
    body: "Si piensas en hacerte daño, o si alguien te está haciendo daño, habla con alguien ahora. En peligro inmediato, llama al número de emergencias de tu país.",
    lines: [
      "España: llama al 024, a cualquier hora. Violencia de género: 016",
      "México: Línea de la Vida, 800\u00a0911\u00a02000, a cualquier hora",
      "Argentina: 0800\u00a0999\u00a00091, a cualquier hora",
      "Estados Unidos: llama al 988 y marca 2 para español",
    ],
    elsewhere: "Encuentra ayuda en otro país",
  },
};

export function Helplines({ language }: { language: Language }) {
  const { title, body, lines, elsewhere } = CONTENT[language];
  return (
    <section className="helplines" lang={language}>
      <h2>{title}</h2>
      <p>{body}</p>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
        <li>
          <a href="https://findahelpline.com" rel="noreferrer">
            {elsewhere}
          </a>
        </li>
      </ul>
    </section>
  );
}
