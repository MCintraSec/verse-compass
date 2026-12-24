/**
 * The feeling Claude reads in a message, and the scene that answers it. A scene does not repeat
 * the feeling: a frightened person gets still water, not a storm. "dawn" is the usual scene.
 */
export const MOOD_FOR = {
  fear: "calm",
  struggle: "strength",
  grief: "comfort",
  tiredness: "rest",
  forgiveness: "mercy",
  loneliness: "company",
  decision: "guidance",
  joy: "joy",
  anger: "gentleness",
  other: "dawn",
} as const;

export type Feeling = keyof typeof MOOD_FOR;
export type Mood = (typeof MOOD_FOR)[Feeling];

export const FEELINGS = Object.keys(MOOD_FOR) as [Feeling, ...Feeling[]];
export const MOODS = Object.values(MOOD_FOR);

export function isMood(value: unknown): value is Mood {
  return MOODS.some((mood) => mood === value);
}
