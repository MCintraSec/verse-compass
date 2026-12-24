import { type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode, useRef, useState } from "react";
import { MAX_QUESTION_LENGTH } from "../lib/limits";
import type { SiteText } from "../lib/site-text";

interface AskFormProps {
  text: SiteText;
  /** Undefined until the visitor's hour is known. */
  greeting: string | undefined;
  phase: "idle" | "searching" | "failed";
  onAsk: (question: string) => Promise<void>;
  autoFocus: boolean;
  children: ReactNode;
}

const SHOW_LEFT_BELOW = 80;

export function AskForm({ text, greeting, phase, onAsk, autoFocus, children }: AskFormProps) {
  const [question, setQuestion] = useState("");
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const searching = phase === "searching";
  const left = MAX_QUESTION_LENGTH - question.length;

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (searching) return;
    if (question.trim()) void onAsk(question.trim());
    else boxRef.current?.focus();
  }

  function submitOnEnter(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  }

  function tryExample(event: MouseEvent, example: string) {
    // The clicked button is about to disappear. Only for the keyboard (detail 0): on a phone,
    // focusing the box would open the on-screen keyboard over the answer.
    if (event.detail === 0) boxRef.current?.focus();
    setQuestion(example);
    void onAsk(example);
  }

  return (
    <div className="ask">
      {/* The line is there from the start, so nothing moves when the greeting arrives. */}
      <p className="greeting">{greeting ?? "\u00a0"}</p>
      <h1 id="question-title">{text.question}</h1>
      <form className="ask-box" onSubmit={submit}>
        <textarea
          ref={boxRef}
          rows={2}
          maxLength={MAX_QUESTION_LENGTH}
          aria-labelledby="question-title"
          aria-describedby="characters-left"
          placeholder={text.hint}
          autoFocus={autoFocus}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={submitOnEnter}
        />
        <div className="ask-row">
          <p id="characters-left" className="characters-left">
            {left <= SHOW_LEFT_BELOW && text.charactersLeft(left)}
          </p>
          <button type="submit" className="find" disabled={searching}>
            {searching ? text.finding : text.find}
          </button>
        </div>
      </form>
      {children}
      {!searching && (
        <ul className="examples" aria-label={text.examplesLabel}>
          {text.examples.map((example) => (
            <li key={example}>
              <button type="button" onClick={(event) => tryExample(event, example)}>
                {example}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
