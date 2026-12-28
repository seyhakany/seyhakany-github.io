"use client";
import { useSyncExternalStore } from "react";
import type { ThemeName } from "@/experience/runtime";
import { THEME_KEY } from "./themeScript";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const current = (): ThemeName => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

/** Remembers the choice, so the other version and the next visit open in the same theme. */
export function toggleTheme() {
  const next = current() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Without storage the choice still lasts until the page is left.
  }
  for (const listener of listeners) listener();
}

/** The theme on the html element, which both versions share. */
export const useThemeName = () => useSyncExternalStore(subscribe, current, () => "dark" as const);
