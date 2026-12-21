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
