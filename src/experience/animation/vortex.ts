import { clamp, smoothstep } from "../math";

/** How long the vortex takes the page, stays empty, and gives it back, in milliseconds. */
export const SWALLOW_MS = 1150;
export const EMPTY_MS = 90;
export const RETURN_MS = 1000;
export const VORTEX_MS = SWALLOW_MS + EMPTY_MS + RETURN_MS;
/** The theme changes in the middle of the empty moment, when nothing is there to see it. */
export const TURN_MS = SWALLOW_MS + EMPTY_MS / 2;

export type VortexState = {
  /** How much of the page is gone, from 0 to 1. */
  swallowed: number;
  /** How clearly the eye that starts it shows, from 0 to 1. */
  eye: number;
  /** How far the eye has turned, in radians. It speeds up until the swirl takes it along. */
  turned: number;
  /** False once the page is on its way back. */
  inward: boolean;
};

/** The vortex at a time after the press, in milliseconds. */
export function vortexAt(age: number): VortexState {
  const inward = age < TURN_MS;
  const swallowed = inward ? clamp(age / SWALLOW_MS) ** 2.8 : (1 - clamp((age - SWALLOW_MS - EMPTY_MS) / RETURN_MS)) ** 2.6;
  const eye = smoothstep(0, 260, age) * (1 - smoothstep(SWALLOW_MS * 0.62, SWALLOW_MS * 0.97, age));
  const seconds = age / 1000;
  return { swallowed, eye, turned: 1.5 * seconds + 7 * seconds ** 3, inward };
}

/** Radians that something travels around the vortex before it falls in. */
const TURN = 3.6;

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
