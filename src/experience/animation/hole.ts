import { clamp, smoothstep } from "../math";

/** How long the black hole swallows the page, stays empty, and gives it back, in milliseconds. */
export const SWALLOW_MS = 950;
export const EMPTY_MS = 130;
export const RETURN_MS = 1050;
export const HOLE_MS = SWALLOW_MS + EMPTY_MS + RETURN_MS;
/** The theme changes in the middle of the empty moment, when nothing is there to see it. */
export const TURN_MS = SWALLOW_MS + EMPTY_MS / 2;

export type HoleState = {
  /** How much of the page is gone, from 0 to 1. */
  swallowed: number;
  /** Size of the hole, from 0 to 1. */
  size: number;
  /** False once the page is on its way back. */
  inward: boolean;
};

/** The black hole at a time after the press, in milliseconds. */
export function holeAt(age: number): HoleState {
  const inward = age < TURN_MS;
  const swallowed = inward ? clamp(age / SWALLOW_MS) ** 2.1 : (1 - clamp((age - SWALLOW_MS - EMPTY_MS) / RETURN_MS)) ** 2.6;
  const size = smoothstep(0, SWALLOW_MS * 0.45, age) * (1 - smoothstep(SWALLOW_MS + EMPTY_MS, HOLE_MS * 0.86, age));
  return { swallowed, size, inward };
}

/** Radians that something travels around the hole before it falls in. */
const TURN = 3.6;

/**
 * Where something is while it spirals in, as a shift from its place. `x` and `y` lead from the
 * hole to that place, and `spin` is 1 for clockwise and -1 for the other way.
 */
export function spiral(x: number, y: number, swallowed: number, spin: number) {
  const angle = TURN * swallowed * spin;
  const left = 1 - swallowed;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: (x * cos - y * sin) * left - x, y: (x * sin + y * cos) * left - y, angle, scale: left };
}
