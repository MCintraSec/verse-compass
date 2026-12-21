import { VerseFinder } from "../components/verse-finder";

export default function Home() {
  return (
    <>
      <main>
        <VerseFinder />
      </main>
      <footer className="footer">
        <p>
          Verses come from the World English Bible and the Bíblia Portuguesa Mundial, both in the
          public domain.
        </p>
        <p>
          In danger, or thinking of hurting yourself? Call 988 in the United States, 188 (CVV) in
          Brazil, or <a href="https://findahelpline.com" rel="noreferrer">find a helpline near you</a>.
        </p>
        <p>
          What you write is sent to Claude, an AI by Anthropic, to choose the verses. This site does
          not save it. Anthropic normally keeps it for 30 days.
        </p>
        <p>
          <a href="https://github.com/MCintraSec/verse-compass">See how it works on GitHub</a>
        </p>
      </footer>
    </>
  );
}
