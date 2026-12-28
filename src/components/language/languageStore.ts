"use client";
import { useSyncExternalStore } from "react";
import { keepInPlace } from "@/components/keepInPlace";
import { content, type Language } from "@/content/translations";
import { LANGUAGE_KEY } from "./languageScript";

/** How long the text takes to turn its edge towards the visitor. Matches the CSS. */
const HALF_TURN = 240;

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

/** Turns the text over like tiles, with the other language on the back. */
export function toggleLanguage() {
  const root = document.documentElement;
  if (root.dataset.flip) return;
  const next = current() === "en" ? "km" : "en";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change(next);
    return;
  }
  root.dataset.flip = "out";
  window.setTimeout(() => {
    change(next);
    root.dataset.flip = "in";
    window.setTimeout(() => delete root.dataset.flip, HALF_TURN * 2);
  }, HALF_TURN);
}

export const useLanguage = () => useSyncExternalStore(subscribe, current, () => "en" as const);

/** Everything the new version says, in the visitor's language. */
export const useContent = () => content[useLanguage()];
