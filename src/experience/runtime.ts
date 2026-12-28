import type { MotionValue } from "motion/react";
import { skills } from "@/content/portfolio";
import { createPlay, type Play } from "./animation/play";
import { createWriting, type Writing } from "./formations/writing";

export type ThemeName = "dark" | "light";

/**
 * Per-frame values shared by the scene systems. These change every frame, so they
 * live outside React state. Only the Director writes to `stage` and `pointer`.
 */
export type Runtime = {
  /** Smoothed stage position used for rendering this frame. */
  stage: number;
  /** Seconds of animation time. Frozen when motion is reduced. */
  time: number;
  delta: number;
  /** 0 while the tiles are scattered, 1 once the window is assembled. */
  intro: number;
  pointer: { x: number; y: number; strength: number };
  ripple: { x: number; y: number; startedAt: number };
  /** Stages whose sections are within a screen of the viewport. */
  nearStages: boolean[];
  /** What the visitor has set in motion. */
  play: Play;
  /** What the tiles of the contact section show. */
  writing: Writing;
  /** How far the camera has flown into a project's screen, from 0 to 1. */
  dive: { index: number; amount: number };
  /** World-space centre the camera is looking at. */
  focus: { x: number; y: number; z: number };
};

export type SceneInputs = {
  stage: MotionValue<number>;
  theme: ThemeName;
  reducedMotion: boolean;
};

export function createRuntime(stageCount: number): Runtime {
  return {
    stage: 0,
    time: 0,
    delta: 0,
    intro: 0,
    pointer: { x: 0, y: 0, strength: 0 },
    ripple: { x: 0, y: 0, startedAt: -100 },
    nearStages: new Array<boolean>(stageCount).fill(false),
    play: createPlay(skills.length),
    writing: createWriting(),
    dive: { index: -1, amount: 0 },
    focus: { x: 0, y: 0, z: 0 },
  };
}
