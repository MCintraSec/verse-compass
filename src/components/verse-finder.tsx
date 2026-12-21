"use client";

import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { findCrisisSigns } from "../lib/crisis";
import { MAX_QUESTION_LENGTH } from "../lib/limits";
import { AnswerView } from "./answer-view";
import { CompassRose } from "./compass-rose";
import { Helplines } from "./helplines";
import { useVerseSearch } from "./use-verse-search";

const EXAMPLES = [
  { text: "I'm afraid of losing my job", lang: "en" },
  { text: "How do I forgive someone who hurt me?", lang: "en" },
  { text: "sinto muita falta do meu pai", lang: "pt" },
];

const SHOW_LEFT_BELOW = 80;

export function VerseFinder() {
  const [question, setQuestion] = useState("");
  const { state, search } = useVerseSearch();
  const searching = state.phase === "searching";
  // Help must not depend on the server answering, or answering in time.
  const crisisLanguage =
    state.phase === "searching" || state.phase === "failed" ? findCrisisSigns(state.question) : null;
  const answerRef = useRef<HTMLDivElement>(null);
  const left = MAX_QUESTION_LENGTH - question.length;
  const ready = question.trim().length > 0 && !searching;

  useEffect(() => {
    if (state.phase !== "idle") answerRef.current?.scrollIntoView({ block: "nearest" });
    if (state.phase === "answered") {
      answerRef.current?.focus({ preventScroll: true });
      answerRef.current?.scrollIntoView();
    }
  }, [state]);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (ready) void search(question.trim());
  }

  function submitOnEnter(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  }

  function tryExample(text: string) {
    setQuestion(text);
    void search(text);
  }

  return (
    <>
      <section className="ask">
        <CompassRose searching={searching} />
        <div className="ask-content">
          <p className="site-name">Verse Compass</p>
          <h1>What are you going through?</h1>
          <form onSubmit={submit}>
            <label htmlFor="question">
              Write it the way you would tell a friend, in English or Portuguese.
            </label>
            <textarea
              id="question"
              rows={3}
              maxLength={MAX_QUESTION_LENGTH}
              aria-describedby="characters-left"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={submitOnEnter}
            />
            <p id="characters-left" className="characters-left">
              {left <= SHOW_LEFT_BELOW && `${left} characters left`}
            </p>
            <button type="submit" className="find" disabled={!ready}>
              {searching ? "Finding verses…" : "Find verses"}
            </button>
          </form>
          <ul className="examples" aria-label="Examples">
            {EXAMPLES.map(({ text, lang }) => (
              <li key={text}>
                <button type="button" lang={lang} disabled={searching} onClick={() => tryExample(text)}>
                  {text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div ref={answerRef} className="answer" role="region" aria-label="Answer" tabIndex={-1}>
        {crisisLanguage && <Helplines language={crisisLanguage} />}
        {/* Always on the page, so screen readers announce each new message in it. */}
        <p role="status" className="status">
          {searching && "Reading through the Bible for you. This takes a few seconds."}
          {state.phase === "failed" && state.message}
        </p>
        {state.phase === "answered" && <AnswerView answer={state.answer} />}
      </div>
    </>
  );
}
