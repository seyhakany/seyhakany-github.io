"use client";
import { useSyncExternalStore } from "react";
import type { ThemeName } from "@/experience/runtime";
import { throughVortex } from "./vortex";
import { THEME_KEY } from "./themeScript";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const current = (): ThemeName => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

/** Remembers the choice, so the other version and the next visit open in the same theme. */
function setTheme(next: ThemeName) {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Without storage the choice still lasts until the page is left.
  }
  for (const listener of listeners) listener();
}

/** Changes the theme inside a vortex that starts at the button where the 3D scene can draw one, and at once elsewhere. */
export function toggleTheme(button?: Element) {
  const next = current() === "dark" ? "light" : "dark";
  const change = () => setTheme(next);
  if (!button || !throughVortex(button, next === "light" ? 1 : -1, change)) change();
}

/** The theme on the html element, which both versions share. */
export const useThemeName = () => useSyncExternalStore(subscribe, current, () => "dark" as const);
