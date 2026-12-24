import { calm, dawn, gentleness, joy, mercy, strength } from "./day-moods";
import { afternoon, evening, lateNight, morning } from "./hours";
import type { SceneName } from "./names";
import { comfort, company, guidance, rest } from "./night-moods";
import type { Scene } from "./paint";

export const SCENES: Record<SceneName, Scene> = {
  lateNight,
  morning,
  afternoon,
  evening,
  calm,
  strength,
  comfort,
  rest,
  mercy,
  company,
  guidance,
  joy,
  gentleness,
  dawn,
};
