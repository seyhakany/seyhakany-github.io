import { describe, expect, it } from "vitest";
import { GREETING_MS, greetingAt } from "@/experience/animation/greeting";
import { changedPath, createGrid, flightAt, throwCube } from "@/experience/animation/splash";
import { TILE_COUNT } from "@/experience/formations/types";

describe("splash", () => {
  const page = { x: 0, y: 0 };
  const grid = createGrid(390, 760, { x: 350, y: 40 });

  it("covers the whole page with a bounded number of cubes", () => {
    for (const [width, height] of [[390, 760], [1440, 900], [3840, 2160]]) {
      const { columns, rows, cubes, ...cell } = createGrid(width, height, { x: 9, y: 9 });
      expect(columns * cell.width).toBeCloseTo(width);
      expect(rows * cell.height).toBeCloseTo(height);
      expect(cubes.length).toBeLessThan(1400);
    }
  });

  it("starts with the old page, ends with the new one, and reaches near places first", () => {
    for (const cube of grid.cubes) {
      expect(flightAt(0, cube)).toBe(0);
      expect(flightAt(1, cube)).toBeCloseTo(1);
    }
    expect(changedPath(grid, 0, page)).toBe("M0 0h0v0z");
    expect(changedPath(grid, 1, page).match(/M/g)).toHaveLength(grid.rows + 1);
    const byDistance = grid.cubes.toSorted((a, b) => a.away - b.away);
    expect(flightAt(0.4, byDistance[0])).toBeGreaterThan(flightAt(0.4, byDistance[byDistance.length - 1]));
  });

  it("hides a place completely at the moment it changes", () => {
    for (const cube of grid.cubes) {
      const { tip, spin, scale, height } = throwCube(0.5, 24, cube);
      expect(Math.abs(tip) + Math.abs(spin)).toBe(0);
      expect(scale).toBeGreaterThan(1);
      // In front of the visitor, never behind.
      expect(height).toBeLessThan(500);
      expect(throwCube(0, 24, cube)).toMatchObject({ height: 0, scale: 0 });
    }
  });
});

describe("greeting", () => {
  it("has every tile at home before and after, and in the word between", () => {
    for (let i = 0; i < TILE_COUNT; i += 1) {
      expect(greetingAt(0, i)).toBe(0);
      expect(greetingAt(1200, i)).toBe(1);
      expect(greetingAt(GREETING_MS, i)).toBe(0);
    }
  });
});
