import type { Language } from "../lib/language";
import { preferenceCookie, type Theme } from "../lib/preferences";
import { SITE_LANGUAGES, SITE_TEXT } from "../lib/site-text";
import { CompassMark } from "./compass-mark";

interface SiteHeaderProps {
  language: Language;
  onLanguage: (language: Language) => void;
  searching: boolean;
}

export function SiteHeader({ language, onLanguage, searching }: SiteHeaderProps) {
  const text = SITE_TEXT[language];
  return (
    <header className="header">
      <p className="site-name">
        <CompassMark searching={searching} />
        Verse Compass
      </p>
      <div className="languages" role="group" aria-label={text.languageMenu}>
        {SITE_LANGUAGES.map((option) => (
          <button
            key={option}
            type="button"
            lang={option}
            aria-label={SITE_TEXT[option].name}
            aria-pressed={option === language}
            onClick={() => onLanguage(option)}
          >
            {option.toUpperCase()}
          </button>
        ))}
      </div>
      <button type="button" className="theme" aria-label={text.switchTheme} onClick={switchTheme}>
        <svg className="moon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2Z" />
        </svg>
        <svg className="sun" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
        </svg>
      </button>
    </header>
  );
}

/** The theme lives on <html>, where the server also puts it, so the page never flashes. */
function switchTheme() {
  const root = document.documentElement;
  const current = root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next: Theme = current === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  document.cookie = preferenceCookie("theme", next);
}
