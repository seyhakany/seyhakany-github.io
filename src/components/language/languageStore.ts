"use client";
import { useSyncExternalStore } from "react";
import { keepInPlace } from "@/components/keepInPlace";
import { content, type Language } from "@/content/translations";
import { currentVortex } from "@/components/theme/vortex";
import { greet } from "./greeting";
import { LANGUAGE_KEY } from "./languageScript";
import { turnText } from "./turnText";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const current = (): Language => (document.documentElement.lang === "km" ? "km" : "en");

/** Swaps the words and keeps the section that is on screen where it was. */
function change(next: Language) {
  const restore = keepInPlace();
  document.documentElement.lang = next;
  try {
    localStorage.setItem(LANGUAGE_KEY, next);
  } catch {
    // Without storage the choice still lasts until the page is left.
  }
  for (const listener of listeners) listener();
  requestAnimationFrame(restore);
}

let turning = false;

/** Turns the text over in a wave from the button, while the tiles greet the visitor in the new language. */
export function toggleLanguage(button: Element) {
  if (turning || currentVortex()) return;
  const next = current() === "en" ? "km" : "en";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change(next);
    return;
  }
  turning = true;
  void greet(content[next].text.hello);
  turnText(button.getBoundingClientRect(), () => change(next), () => {
    turning = false;
  });
}

export const useLanguage = () => useSyncExternalStore(subscribe, current, () => "en" as const);

/** Everything the new version says, in the visitor's language. */
export const useContent = () => content[useLanguage()];
