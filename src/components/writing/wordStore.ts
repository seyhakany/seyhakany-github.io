import type { Word } from "@/experience/formations/writing";

/** The word the visitor asked the tiles to write, or null for the SK mark. */
let word: Word | null = null;
const listeners = new Set<() => void>();

export const currentWord = () => word;
export function setWord(next: Word | null) {
  word = next;
  for (const listener of listeners) listener();
}
export const onWord = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
