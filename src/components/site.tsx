"use client";

import { useEffect, useRef, useState } from "react";
import { findCrisisSigns } from "../lib/crisis";
import type { Language } from "../lib/language";
import { preferenceCookie } from "../lib/preferences";
import { SITE_TEXT } from "../lib/site-text";
import { AnswerView } from "./answer-view";
import { AskForm } from "./ask-form";
import { Helplines } from "./helplines";
import { Horizon } from "./horizon";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { failureMessage, useVerseSearch } from "./use-verse-search";

/** The page is night while the visitor writes and turns to day when the answer arrives. */
export function Site({ initialLanguage }: { initialLanguage: Language }) {
  const [language, setLanguage] = useState(initialLanguage);
  const [askedBefore, setAskedBefore] = useState(false);
  const { state, search, reset } = useVerseSearch();
  const answerRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);
  const text = SITE_TEXT[language];
  const searching = state.phase === "searching";
  // Help must not depend on the server answering, or answering in time.
  const crisisLanguage =
    state.phase === "searching" || state.phase === "failed" ? findCrisisSigns(state.question, language) : null;

  useEffect(() => {
    if (state.phase !== "answered") return;
    answerRef.current?.focus({ preventScroll: true });
    document.documentElement.scrollIntoView();
  }, [state]);

  // On a phone the helplines would otherwise start below the screen.
  useEffect(() => {
    if (crisisLanguage) helpRef.current?.scrollIntoView({ block: "nearest" });
  }, [crisisLanguage]);

  function changeLanguage(next: Language) {
    setLanguage(next);
    document.documentElement.lang = next;
    document.cookie = preferenceCookie("language", next);
  }

  function askAgain() {
    setAskedBefore(true);
    reset();
  }

  return (
    <div className="site" data-time={state.phase === "answered" ? "day" : "night"}>
      <div className="sky">
        <SiteHeader language={language} onLanguage={changeLanguage} searching={searching} />
        <main>
          {state.phase === "answered" ? (
            <div ref={answerRef} className="answer" role="region" aria-label={text.answerLabel} tabIndex={-1}>
              <AnswerView question={state.question} answer={state.answer} text={text} onAskAgain={askAgain} />
            </div>
          ) : (
            <AskForm text={text} phase={state.phase} onAsk={(question) => search(question, language)} autoFocus={askedBefore}>
              {crisisLanguage && (
                <div ref={helpRef}>
                  <Helplines language={crisisLanguage} />
                </div>
              )}
              {/* Always on the page, so screen readers announce each new message in it. */}
              <p role="status" className="status">
                {searching && text.searching}
                {state.phase === "failed" && failureMessage(state.failure, text)}
              </p>
            </AskForm>
          )}
        </main>
        {state.phase !== "answered" && <Horizon />}
      </div>
      <SiteFooter text={text} />
    </div>
  );
}
