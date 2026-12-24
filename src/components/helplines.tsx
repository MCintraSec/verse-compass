import { useId, useState } from "react";
import { type Country, guessCountry, isCountry } from "../lib/country";
import { countryNames, HELP_WORDS, HELPLINE_DIRECTORY, helpItems } from "../lib/helplines";
import type { Language } from "../lib/language";

/** "other" is a choice as well: it must not be replaced by the guess. */
export type CountryChoice = Country | "other";

interface HelplinesProps {
  language: Language;
  /** Undefined until the visitor picks one. */
  choice: CountryChoice | undefined;
  onChoice: (choice: CountryChoice) => void;
}

/** Only shown after a question, so it never runs on the server. */
export function Helplines({ language, choice, onChoice }: HelplinesProps) {
  const [guess] = useState(guessFromBrowser);
  const selectId = useId();
  const words = HELP_WORDS[language];
  const selected = choice ?? guess ?? "other";
  return (
    <section className="helplines" lang={language}>
      <h2>{words.title}</h2>
      <p>{words.body}</p>
      <p className="helplines-country">
        <label htmlFor={selectId}>{words.country}</label>
        <select
          id={selectId}
          value={selected}
          onChange={({ target }) => onChoice(isCountry(target.value) ? target.value : "other")}
        >
          {countryNames(language).map(({ country, name }) => (
            <option key={country} value={country}>
              {name}
            </option>
          ))}
          <option value="other">{words.otherCountry}</option>
        </select>
      </p>
      <ul aria-live="polite">
        {selected === "other" ? (
          <li>{words.localEmergency}</li>
        ) : (
          helpItems(selected, language).map(({ before, number, after }) => (
            <li key={before + number}>
              {before} <PhoneNumber number={number} />
              {after}
            </li>
          ))
        )}
        <li>
          <a href={HELPLINE_DIRECTORY} rel="noreferrer">
            {words.directory}
          </a>
        </li>
      </ul>
    </section>
  );
}

/** iPhones refuse links to numbers with a "*", and a link that does nothing is worse than none. */
function PhoneNumber({ number }: { number: string }) {
  if (number.includes("*")) return <span className="phone">{number}</span>;
  return (
    <a className="phone" href={`tel:${number.replaceAll(" ", "")}`}>
      {number}
    </a>
  );
}

function guessFromBrowser(): Country | undefined {
  return guessCountry(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.languages);
}
