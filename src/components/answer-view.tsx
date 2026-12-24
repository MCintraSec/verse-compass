import type { Answer } from "../lib/find-verses";
import type { SiteText } from "../lib/site-text";
import type { ShownVerse } from "../lib/verify";
import { CopyButton } from "./copy-button";
import { type CountryChoice, Helplines } from "./helplines";

interface AnswerViewProps {
  question: string;
  answer: Answer;
  text: SiteText;
  onAskAgain: () => void;
  /** Whose helplines to show, once the visitor has said so. */
  country: CountryChoice | undefined;
  onCountry: (country: CountryChoice) => void;
}

export function AnswerView({ question, answer, text, onAskAgain, country, onCountry }: AnswerViewProps) {
  const { status, language, verses, showHelplines } = answer;
  return (
    <>
      <h1 className="visually-hidden">
        {status === "found" ? text.verses(verses.length) : text.answerLabel}
      </h1>
      <div className="asked">
        <p>{question}</p>
        <button type="button" onClick={onAskAgain}>
          {text.askAgain}
        </button>
      </div>
      {showHelplines && <Helplines language={language} choice={country} onChoice={onCountry} />}
      {status === "found" ? (
        <ol className="verses">
          {verses.map((verse) => (
            <VerseItem key={verse.id} verse={verse} language={language} text={text} />
          ))}
        </ol>
      ) : (
        <p className="no-verse">{status === "none" ? text.noVerse : text.declined}</p>
      )}
    </>
  );
}

interface VerseItemProps {
  verse: ShownVerse;
  language: string;
  text: SiteText;
}

function VerseItem({ verse, language, text }: VerseItemProps) {
  return (
    <li className="verse">
      <figure lang={language}>
        <blockquote>{verse.text}</blockquote>
        <figcaption>
          <cite>{verse.reference}</cite>
          <span>{verse.translation}</span>
        </figcaption>
      </figure>
      <div className="note">
        <p className="note-label">{text.aiNote}</p>
        <p lang={language}>{verse.explanation}</p>
      </div>
      <CopyButton content={`${verse.text} (${verse.reference}, ${verse.translation})`} text={text} />
    </li>
  );
}
