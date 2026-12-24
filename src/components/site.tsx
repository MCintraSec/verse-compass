"use client";

import { useEffect, useRef, useState } from "react";
import { findCrisisSigns } from "../lib/crisis";
import type { Language } from "../lib/language";
import { preferenceCookie } from "../lib/preferences";
import { SITE_TEXT } from "../lib/site-text";
import { toneOf } from "../scenes/names";
import { AnswerView } from "./answer-view";
import { AskForm } from "./ask-form";
import { type CountryChoice, Helplines } from "./helplines";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { SkyScene } from "./sky-scene";
import { useDarkTheme, useDayPart } from "./use-device";
import { failureMessage, useVerseSearch } from "./use-verse-search";

/** The sky shows the visitor's own hour while they write, and answers their feeling with the verses. */
export function Site({ initialLanguage }: { initialLanguage: Language }) {
  const [language, setLanguage] = useState(initialLanguage);
  const [askedBefore, setAskedBefore] = useState(false);
  // Kept only while the page is open. A cookie would leave a trace that someone asked for help,
  // on a device they may share with the person who hurts them.
  const [country, setCountry] = useState<CountryChoice>();
  const [paused, setPaused] = useState(false);
  const { state, search, reset } = useVerseSearch();
  const dark = useDarkTheme();
  const dayPart = useDayPart();
  const scene = state.phase === "answered" ? state.answer.mood : dayPart;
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
    <div
      className="site"
      data-tone={scene ? toneOf(scene, dark) : "dark"}
      data-changed={askedBefore || state.phase === "answered"}
    >
      <SkyScene name={scene} dark={dark} paused={paused} />
      <div className="sky">
        <SiteHeader language={language} onLanguage={changeLanguage} searching={searching} />
        <main>
          {state.phase === "answered" ? (
            <div ref={answerRef} className="answer" role="region" aria-label={text.answerLabel} tabIndex={-1}>
              <AnswerView
                question={state.question}
                answer={state.answer}
                text={text}
                onAskAgain={askAgain}
                country={country}
                onCountry={setCountry}
              />
            </div>
          ) : (
            <AskForm
              text={text}
              greeting={dayPart && text.greetings[dayPart]}
              phase={state.phase}
              onAsk={(question) => search(question, language)}
              autoFocus={askedBefore}
            >
              {crisisLanguage && (
                <div ref={helpRef}>
                  <Helplines language={crisisLanguage} choice={country} onChoice={setCountry} />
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
      </div>
      <SiteFooter text={text} paused={paused} onPause={setPaused} />
    </div>
  );
}
