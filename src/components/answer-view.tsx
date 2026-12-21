import type { Answer } from "../lib/find-verses";
import type { ShownVerse } from "../lib/verify";
import { Helplines } from "./helplines";

const EMPTY_MESSAGES = {
  none: "No verse we found truly fits what you wrote, and we would rather say so than stretch one. Try describing how you feel or what is happening in other words.",
  declined: "The AI that chooses the verses declined to answer this one. Try writing it in another way.",
};

export function AnswerView({ answer }: { answer: Answer }) {
  const { status, language, verses, showHelplines } = answer;
  return (
    <>
      {showHelplines && <Helplines language={language} />}
      {status === "found" ? (
        <>
          <h2>{verses.length === 1 ? "A verse for this" : "Verses for this"}</h2>
          <p className="legend">
            <span className="key key-verse">White is the Bible, word for word.</span>
            <span className="key key-explanation">Sand is why it may fit, written by AI.</span>
          </p>
          <ol className="verses" lang={language}>
            {verses.map((verse) => (
              <VerseCard key={verse.id} verse={verse} />
            ))}
          </ol>
        </>
      ) : (
        <p className="status">{EMPTY_MESSAGES[status]}</p>
      )}
    </>
  );
}

function VerseCard({ verse }: { verse: ShownVerse }) {
  return (
    <li className="verse">
      <figure>
        <blockquote>{verse.text}</blockquote>
        <figcaption>
          <cite>{verse.reference}</cite>
          <span>{verse.translation}</span>
        </figcaption>
      </figure>
      <p className="explanation">{verse.explanation}</p>
    </li>
  );
}
