import { describe, expect, it } from "vitest";
import { bendAt } from "@/components/ui/refraction";
import { nearestSlot } from "@/components/ui/useGlassDrag";

const at = (x: number, y: number) => bendAt(x, y, 300, 200, 28, 20);

describe("glass refraction", () => {
  it("leaves the middle clear", () => {
    expect(at(150, 100)).toEqual({ x: 0, y: 0 });
  });
  it("bends most at the edge, along its outward direction", () => {
    const edge = at(299.5, 100);
    expect(edge.x).toBeGreaterThan(0.9);
    expect(edge.y).toBe(0);
    expect(at(290, 100).x).toBeLessThan(edge.x);
    expect(at(0.5, 100).x).toBeCloseTo(-edge.x);
  });
  it("stays within the range the map can store", () => {
    for (let x = 0; x <= 300; x += 5) {
      for (let y = 0; y <= 200; y += 5) expect(Math.hypot(at(x, y).x, at(x, y).y)).toBeLessThanOrEqual(1.0001);
    }
  });
});

describe("glass highlight", () => {
  it("settles on the item whose centre is nearest, whatever the widths", () => {
    const slots = [{ centre: 30 }, { centre: 110 }, { centre: 170 }];
    expect(nearestSlot(slots, 69).centre).toBe(30);
    expect(nearestSlot(slots, 71).centre).toBe(110);
    expect(nearestSlot(slots, 900).centre).toBe(170);
  });
});
