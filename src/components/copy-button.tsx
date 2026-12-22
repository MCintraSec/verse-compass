import { useState } from "react";
import type { SiteText } from "../lib/site-text";

export function CopyButton({ content, text }: { content: string; text: SiteText }) {
  const [result, setResult] = useState<"copy" | "copied" | "copyFailed">("copy");

  async function copy() {
    try {
      await navigator.clipboard.writeText(content);
      setResult("copied");
    } catch {
      setResult("copyFailed");
    }
  }

  return (
    <button type="button" className="copy" aria-live="polite" onClick={copy}>
      {text[result]}
    </button>
  );
}
