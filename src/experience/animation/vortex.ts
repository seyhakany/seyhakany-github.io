import { clamp } from "../math";

/** How long the vortex takes the page, stays empty, and gives it back, in milliseconds. */
export const SWALLOW_MS = 1000;
export const EMPTY_MS = 90;
export const RETURN_MS = 1000;
export const VORTEX_MS = SWALLOW_MS + EMPTY_MS + RETURN_MS;
/** The theme changes in the middle of the empty moment, when nothing is there to see it. */
export const TURN_MS = SWALLOW_MS + EMPTY_MS / 2;

export type VortexState = {
  /** How much of the page is gone, from 0 to 1. */
  swallowed: number;
  /** False once the page is on its way back. */
  inward: boolean;
};

/** The vortex at a time after the press, in milliseconds. */
export function vortexAt(age: number): VortexState {
  const inward = age < TURN_MS;
  const swallowed = inward ? clamp(age / SWALLOW_MS) ** 2.3 : (1 - clamp((age - SWALLOW_MS - EMPTY_MS) / RETURN_MS)) ** 2.6;
  return { swallowed, inward };
}

/** Radians that something travels around the vortex before it falls in. */
const TURN = 0.55;

/**
 * Where something is while it spirals in, as a shift from its place. `x` and `y` lead from the
 * vortex to that place, and `spin` is 1 for clockwise and -1 for the other way.
 */
export function spiral(x: number, y: number, swallowed: number, spin: number) {
  const angle = TURN * swallowed * spin;
  const left = 1 - swallowed;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: (x * cos - y * sin) * left - x, y: (x * sin + y * cos) * left - y, angle, scale: left };
}
