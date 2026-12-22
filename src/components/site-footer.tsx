import type { SiteText } from "../lib/site-text";

export function SiteFooter({ text }: { text: SiteText }) {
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
      </div>
    </footer>
  );
}
