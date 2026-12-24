import type { SiteText } from "../lib/site-text";

interface SiteFooterProps {
  text: SiteText;
  paused: boolean;
  onPause: (paused: boolean) => void;
}

export function SiteFooter({ text, paused, onPause }: SiteFooterProps) {
  return (
    <footer className="footer">
      <div className="footer-content">
        <p>{text.sources}</p>
        <p>
          {text.danger}{" "}
          <a href="https://findahelpline.com" rel="noreferrer">
            {text.dangerLink}
          </a>
          .
        </p>
        <p>{text.privacy}</p>
        <p>
          <a href="https://github.com/MCintraSec/verse-compass">{text.code}</a>
        </p>
        <button type="button" onClick={() => onPause(!paused)}>
          {paused ? text.playSky : text.pauseSky}
        </button>
      </div>
    </footer>
  );
}
