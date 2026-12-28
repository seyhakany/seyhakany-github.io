import { projects, skills } from "@/content/portfolio";

/**
 * A stage is one resting point of the journey. Each one matches a page section
 * (`data-stage`), and the scene is a pure function of the position between them.
 */
export const HOME = 0;
export const FIRST_PROJECT = 1;
export const LAST_PROJECT = projects.length;
export const ABOUT = LAST_PROJECT + 1;
export const FIRST_SKILL = ABOUT + 1;
export const CONTACT = FIRST_SKILL + skills.length;
export const STAGE_COUNT = CONTACT + 1;

/** World layout: the visitor travels along -z, from the window to the studio. */
export const FLOOR_Y = -3.3;
const FIRST_PROJECT_Z = -20;
const PROJECT_SPACING = 12;

export function projectPosition(index: number) {
  return {
    x: index % 2 === 0 ? 2.4 : -2.4,
    y: 0.2,
    z: FIRST_PROJECT_Z - index * PROJECT_SPACING,
  };
}

export const STUDIO_Z = projectPosition(projects.length - 1).z - 24;
