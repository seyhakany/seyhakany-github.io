import { describe, expect, it } from "vitest";
import { GREETING_MS, greetingAt } from "@/experience/animation/greeting";
import { VORTEX_MS, SWALLOW_MS, TURN_MS, vortexAt, spiral } from "@/experience/animation/vortex";
import { TILE_COUNT } from "@/experience/formations/types";

describe("vortex", () => {
  it("starts and ends with the page in place, and is empty when the theme changes", () => {
    for (const age of [0, VORTEX_MS]) expect(vortexAt(age)).toMatchObject({ swallowed: 0, eye: 0 });
    for (const age of [SWALLOW_MS, TURN_MS - 1, TURN_MS + 1]) expect(vortexAt(age).swallowed).toBe(1);
  });

  it("takes things from their place into the middle", () => {
    expect(spiral(120, -40, 0, 1)).toMatchObject({ x: 0, y: 0, scale: 1 });
    const end = spiral(120, -40, 1, 1);
    expect(end.x).toBeCloseTo(-120);
    expect(end.y).toBeCloseTo(40);
    expect(spiral(100, 0, 0.3, 1).y).toBeGreaterThan(0);
    expect(spiral(100, 0, 0.3, -1).y).toBeLessThan(0);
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
