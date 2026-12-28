import { shapeWord } from "@/components/writing/shapeWord";
import { GREETING_MS, type Greeting } from "@/experience/animation/greeting";

let greeting: Greeting | null = null;
let asked = 0;
/** Set by the 3D scene while its tiles can fly. */
let canGreet = false;

export const setCanGreet = (value: boolean) => void (canGreet = value);
/** The greeting the tiles are spelling now, if any. */
export const currentGreeting = () => {
  if (greeting && performance.now() - greeting.startedAt > GREETING_MS) greeting = null;
  return greeting;
};

/** Lets the tiles leave the scene for a moment to spell a word in front of the visitor. */
export async function greet(text: string) {
  if (!canGreet) return;
  asked += 1;
  const mine = asked;
  const word = await shapeWord(text);
  // A later press wins. A word still in the air keeps its start, so no tile jumps.
  if (!word || mine !== asked) return;
  greeting = { word, startedAt: currentGreeting()?.startedAt ?? performance.now() };
}
