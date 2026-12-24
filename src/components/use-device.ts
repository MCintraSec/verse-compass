import { useSyncExternalStore } from "react";
import { type DayPart, dayPartAt } from "../scenes/names";

const DARK_DEVICE = "(prefers-color-scheme: dark)";
const MINUTE_MS = 60_000;

export function isDarkTheme(): boolean {
  const chosen = document.documentElement.dataset.theme;
  return chosen ? chosen === "dark" : matchMedia(DARK_DEVICE).matches;
}

/** Follows both the button in the header, which writes on <html>, and the device's own setting. */
function watchTheme(changed: () => void): () => void {
  const device = matchMedia(DARK_DEVICE);
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  device.addEventListener("change", changed);
  return () => {
    observer.disconnect();
    device.removeEventListener("change", changed);
  };
}

export function useDarkTheme(): boolean {
  return useSyncExternalStore(watchTheme, isDarkTheme, () => false);
}

function watchClock(changed: () => void): () => void {
  const timer = setInterval(changed, MINUTE_MS);
  return () => clearInterval(timer);
}

/** Undefined on the server, which cannot know what time it is for the visitor. */
export function useDayPart(): DayPart | undefined {
  return useSyncExternalStore(watchClock, () => dayPartAt(new Date().getHours()), () => undefined);
}
