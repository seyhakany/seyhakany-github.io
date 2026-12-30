import { describe, expect, it } from "vitest";
import { fitDistance, poses, samplePose } from "@/experience/animation/poses";
import { LAST_STEP } from "@/experience/animation/play";
import { experience } from "@/content/portfolio";
import { createWriting } from "@/experience/formations/writing";
import { formations } from "@/experience/formations";
import { careerStepCount, stepSpots } from "@/experience/formations/careerSteps";
import { WINDOW_COLUMNS, WINDOW_ROWS, layoutParts, windowLayout } from "@/experience/formations/layout";
import { TILE_COUNT, createTile } from "@/experience/formations/types";
import { STAGE_COUNT } from "@/experience/stages";

const context = { time: 3.2, theme: "dark" as const, focusX: 0, focusZ: -44, spins: [{ angle: 1 }, { angle: 2 }, { angle: 3 }], steps: [0, 0.4, 0, 1, 0], writing: createWriting() };

describe("window layout", () => {
  it("uses every tile and only known parts", () => {
    expect(windowLayout).toHaveLength(WINDOW_ROWS);
    for (const line of windowLayout) {
      expect(line).toHaveLength(WINDOW_COLUMNS);
      for (const key of line) expect(layoutParts).toHaveProperty(key);
    }
    expect(WINDOW_COLUMNS * WINDOW_ROWS).toBe(TILE_COUNT);
    expect(careerStepCount).toBe(TILE_COUNT);
  });
});

describe("formations", () => {
  it("has one for every stage, with a finite place for every tile", () => {
    expect(formations).toHaveLength(STAGE_COUNT);
    const tile = createTile();
    for (const formation of formations) {
      for (let i = 0; i < TILE_COUNT; i += 1) {
        formation.sample(i, context, tile);
        for (const value of Object.values(tile)) expect(Number.isFinite(value)).toBe(true);
        expect(Math.min(tile.width, tile.height, tile.depth)).toBeGreaterThan(0);
      }
    }
  });

  it("depends only on its input, so scrolling back retraces the same path", () => {
    for (const formation of formations) {
      const first = createTile();
      const second = createTile();
      formation.sample(321, context, first);
      formation.sample(12, { ...context, time: 9, focusZ: -80 }, second);
      formation.sample(321, context, second);
      expect(second).toEqual(first);
    }
  });
});

describe("camera", () => {
  it("rests exactly on each stage", () => {
    poses.forEach((pose, stage) => {
      const sampled = samplePose(stage, { ...pose });
      for (const [key, value] of Object.entries(pose)) {
        expect(sampled[key as keyof typeof pose]).toBeCloseTo(value, 6);
      }
    });
  });

  it("stays inside the journey when the scroll position overshoots", () => {
    expect(samplePose(-0.2, { ...poses[0] })).toEqual(poses[0]);
    const last = poses[poses.length - 1];
    expect(samplePose(STAGE_COUNT + 1, { ...last }).tz).toBeCloseTo(last.tz, 6);
  });

  it("moves further away on narrow screens so the subject still fits", () => {
    const share = { width: 0.9, height: 0.45 };
    expect(fitDistance(10, 7, 32, 390 / 844, share)).toBeGreaterThan(fitDistance(10, 7, 32, 1.7, share));
  });
});

it("has a career step for every role", () => {
  expect(stepSpots).toHaveLength(experience.flatMap((job) => job.roles).length);
  expect(stepSpots).toHaveLength(LAST_STEP + 1);
});
