import {
  ABOUT,
  CONTACT,
  FIRST_PROJECT,
  FIRST_SKILL,
  HOME,
  LAST_PROJECT,
  STAGE_COUNT,
} from "../stages";
import { brandMark } from "./brandMark";
import { browserWindow } from "./browserWindow";
import { careerSteps } from "./careerSteps";
import { floor } from "./floor";
import { angularLogo, reactLogo, vueLogo } from "./logos";
import type { Formation } from "./types";

const special = new Map<number, Formation>([
  [HOME, browserWindow(0)],
  [ABOUT, careerSteps],
  [FIRST_SKILL, reactLogo],
  [FIRST_SKILL + 1, vueLogo],
  [FIRST_SKILL + 2, angularLogo],
  [CONTACT, brandMark],
]);

/** The shape the tiles take at each stage. */
export const formations: readonly Formation[] = Array.from({ length: STAGE_COUNT }, (_, stage) => {
  if (stage >= FIRST_PROJECT && stage <= LAST_PROJECT) return floor;
  const formation = special.get(stage);
  if (!formation) throw new Error(`No formation for stage ${stage}`);
  return formation;
});
