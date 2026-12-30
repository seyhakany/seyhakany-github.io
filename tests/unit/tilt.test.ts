import { expect, it } from "vitest";
import { createTilt } from "@/components/card/tilt";

/** The lean after holding one pose and then quickly moving to another. */
const lean = (from: [number, number, number], to: [number, number, number], screen = 0) => {
  const tilt = createTilt();
  tilt(...from, screen, 0);
  return tilt(...to, screen, 16);
};

it("starts flat however the phone is held", () => {
  const { rotateX, rotateY } = createTilt()(120, 65, -20, 0, 0);
  expect(rotateX).toBeCloseTo(0);
  expect(rotateY).toBeCloseTo(0);
});

it("leans against the phone, like a card that hangs still behind the glass", () => {
  expect(lean([0, 40, 0], [0, 50, 0]).rotateX).toBeGreaterThan(8);
  expect(lean([0, 0, 0], [0, 0, 10]).rotateY).toBeLessThan(-8);
});

it("does not jump when the phone passes upright", () => {
  expect(lean([0, 88, 0], [0, 92, 0]).rotateX).toBeCloseTo(4.8, 1);
});

it("follows the screen into landscape", () => {
  const { rotateX, rotateY } = lean([0, 0, 0], [0, 10, 0], 90);
  expect(Math.abs(rotateX)).toBeLessThan(0.1);
  expect(Math.abs(rotateY)).toBeGreaterThan(8);
});

it("settles flat again when the phone rests in a new pose", () => {
  const tilt = createTilt();
  tilt(0, 40, 0, 0, 0);
  tilt(0, 60, 0, 0, 16);
  expect(Math.abs(tilt(0, 60, 0, 0, 30_000).rotateX)).toBeLessThan(0.5);
});
