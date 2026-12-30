import { damp, lerp, smoothstep } from "../math";
import { ABOUT } from "../stages";

/** A logo turned by hand. It keeps its momentum, then settles facing forward again. */
export type Spin = { angle: number; velocity: number; held: number | null };

/**
 * The marker on the career steps. It hops one step at a time towards its target.
 * `sent` is false until the visitor arrives at the steps.
 */
export type Marker = { from: number; to: number; progress: number; target: number; sent: boolean };

/** Everything the visitor can set in motion. Advanced once per frame by the Director. */
export type Play = {
  /** One for each framework, in the order of the skills. */
  spins: Spin[];
  /** How far each career step is raised, from 0 to 1. */
  steps: number[];
  marker: Marker;
  /** Where and when the SK mark was last tapped. */
  burst: { x: number; y: number; startedAt: number };
};

export const LAST_STEP = 4;
const HOP_SECONDS = 0.5;
const FRICTION = 0.9;
/** Radians per second below which a logo turns to face the visitor. */
const SLOW = 1.4;
const FULL_TURN = Math.PI * 2;

export const BURST_SECONDS = 2.9;

const waiting: Marker = { from: 0, to: 0, progress: 1, target: 0, sent: false };

export const createPlay = (skills: number): Play => ({
  spins: Array.from({ length: skills }, () => ({ angle: 0, velocity: 0, held: null })),
  steps: Array.from({ length: LAST_STEP + 1 }, () => 0),
  marker: { ...waiting },
  burst: { x: 0, y: 0, startedAt: -100 },
});

/** Turns a logo to an angle by hand, or lets it go with `null`. */
export function holdSpin(play: Play, index: number, angle: number | null) {
  play.spins[index].held = angle;
}

export function sendMarker(play: Play, step: number) {
  play.marker.target = step;
  play.marker.sent = true;
}

export function startBurst(play: Play, x: number, y: number, time: number) {
  if (time - play.burst.startedAt >= BURST_SECONDS) play.burst = { x, y, startedAt: time };
}

export function advanceSpin(spin: Spin, delta: number) {
  if (delta <= 0) return;
  if (spin.held !== null) {
    const next = damp(spin.angle, spin.held, 22, delta);
    spin.velocity = lerp(spin.velocity, (next - spin.angle) / delta, 0.35);
    spin.angle = next;
    return;
  }
  spin.velocity *= Math.exp(-FRICTION * delta);
  if (Math.abs(spin.velocity) > SLOW) {
    spin.angle += spin.velocity * delta;
    return;
  }
  // Finish the turn it is on rather than unwinding all of them.
  const front = Math.round((spin.angle + spin.velocity * 0.6) / FULL_TURN) * FULL_TURN;
  spin.velocity += ((front - spin.angle) * 9 - spin.velocity * 5) * delta;
  spin.angle += spin.velocity * delta;
}

export function advanceMarker(marker: Marker, delta: number) {
  marker.progress = Math.min(1, marker.progress + delta / HOP_SECONDS);
  if (marker.progress < 1 || marker.to === marker.target) return;
  marker.from = marker.to;
  marker.to += Math.sign(marker.target - marker.to);
  marker.progress = 0;
}

/** How far the mark's tiles are thrown apart at `age` seconds after a tap. `delay` is 0 to 1. */
export function burstAmount(age: number, delay: number) {
  if (age < 0 || age > BURST_SECONDS) return 0;
  return smoothstep(0, 0.4, age) * (1 - smoothstep(0.9 + delay * 0.8, 2.1 + delay * 0.8, age));
}

export function advancePlay(play: Play, stage: number, delta: number) {
  for (const spin of play.spins) advanceSpin(spin, delta);
  const { marker, steps } = play;
  const away = Math.abs(stage - ABOUT);
  // The climb starts on arrival, and again on the next visit.
  if (away > 0.95) Object.assign(marker, waiting);
  else if (away < 0.3 && !marker.sent) {
    // Lands on the first step before it sets off.
    sendMarker(play, LAST_STEP);
    marker.progress = 0;
  }
  advanceMarker(marker, delta);
  const landed = marker.progress > 0.75 ? marker.to : -1;
  for (let i = 0; i < steps.length; i += 1) {
    steps[i] = damp(steps[i], i === landed && away < 0.6 ? 1 : 0, 9, delta);
  }
}

/** Without movement the marker simply stands on its step and logos stay where they are put. */
export function settlePlay(play: Play) {
  for (const spin of play.spins) {
    if (spin.held !== null) spin.angle = spin.held;
    spin.velocity = 0;
  }
  const { marker, steps } = play;
  if (!marker.sent) sendMarker(play, LAST_STEP);
  Object.assign(marker, { from: marker.target, to: marker.target, progress: 1 });
  for (let i = 0; i < steps.length; i += 1) steps[i] = i === marker.target ? 1 : 0;
}
