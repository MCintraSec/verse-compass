import type { Mood } from "../lib/mood";

/** Kept apart from the drawings, which are only downloaded after the page is ready to use. */
export type DayPart = "lateNight" | "morning" | "afternoon" | "evening";
export type SceneName = Mood | DayPart;

/** Uses the clock of the visitor's own device, which already knows its time zone. */
export function dayPartAt(hour: number): DayPart {
  if (hour < 5) return "lateNight";
  if (hour < 12) return "morning";
  return hour < 18 ? "afternoon" : "evening";
}

const NIGHT_SCENES: ReadonlySet<SceneName> = new Set<SceneName>([
  "lateNight",
  "evening",
  "comfort",
  "rest",
  "company",
  "guidance",
]);

/** Whether words on the scene must be light ("dark" sky) or dark ("light" sky). */
export function toneOf(name: SceneName, darkTheme: boolean): "light" | "dark" {
  return darkTheme || NIGHT_SCENES.has(name) ? "dark" : "light";
}
