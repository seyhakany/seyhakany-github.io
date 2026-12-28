import type { Word } from "../formations/writing";
import { hash, smoothstep } from "../math";

/** How long the tiles take to fly up, how long the word stays, and how long they take back. */
const UP_MS = 850;
const STAY_MS = 950;
const DOWN_MS = 850;
export const GREETING_MS = UP_MS + STAY_MS + DOWN_MS;
/** Share of a flight used to let the tiles leave one after another. */
const STAGGER = 0.5;

export type Greeting = { word: Word; startedAt: number };

/** How far one tile is on its way to the word at a time after the start, from 0 to 1. */
export function greetingAt(age: number, index: number) {
  const delay = hash(index * 19 + 5) * STAGGER;
  const part = (from: number, length: number) => smoothstep(delay, delay + 1 - STAGGER, (age - from) / length);
  return part(0, UP_MS) * (1 - part(UP_MS + STAY_MS, DOWN_MS));
}
