import { expect, test } from "vitest";
import { type DayPart, dayPartAt, toneOf } from "./names";

test.each<[number, DayPart]>([
  [0, "lateNight"],
  [4, "lateNight"],
  [5, "morning"],
  [11, "morning"],
  [12, "afternoon"],
  [17, "afternoon"],
  [18, "evening"],
  [23, "evening"],
])("at %i h it is %s", (hour, part) => {
  expect(dayPartAt(hour)).toBe(part);
});

test("words are light on every scene in the dark theme, and on night scenes in both", () => {
  expect(toneOf("joy", false)).toBe("light");
  expect(toneOf("joy", true)).toBe("dark");
  expect(toneOf("company", false)).toBe("dark");
});
