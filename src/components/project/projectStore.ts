import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { projects } from "@/content/portfolio";

/** How long the camera flies into a screen before its page appears, in milliseconds. */
export const DIVE_MS = 750;
/** How long the page takes to fade away. Matches the CSS. */
const LEAVE_MS = 260;

type State = { id: string | null; phase: "diving" | "open" | "closing" };

let state: State = { id: null, phase: "closing" };
let timer = 0;
/** Set by the 3D scene while it can fly. Without it, pages open at once. */
let canDive = false;
/** Whether closing should return to the history entry the visitor came from. */
let pushed = false;

const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  document.documentElement.toggleAttribute("data-diving", next.id !== null && next.phase !== "closing");
  for (const listener of listeners) listener();
};
export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const setCanDive = (value: boolean) => void (canDive = value);

/** The project the camera is flying into or resting at, as its position in the list, or -1. */
export const diveTarget = () => (state.id && state.phase !== "closing" ? projects.findIndex(({ id }) => id === state.id) : -1);
/** True while a project's page covers the scene completely. */
export const isCovered = () => state.phase === "open" && state.id !== null;

const addressOf = (id: string | null) => {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("project", id);
  else url.searchParams.delete("project");
  return `${url.pathname}${url.search}${url.hash}`;
};

function show(id: string, dive: boolean) {
  window.clearTimeout(timer);
  if (!dive) {
    set({ id, phase: "open" });
    return;
  }
  set({ id, phase: "diving" });
  timer = window.setTimeout(() => set({ id, phase: "open" }), DIVE_MS);
}

function hide() {
  if (!state.id || state.phase === "closing") return;
  window.clearTimeout(timer);
  set({ id: state.id, phase: "closing" });
  timer = window.setTimeout(() => set({ id: null, phase: "closing" }), LEAVE_MS);
}

/** Opens a project's page. It has its own address, so it can be shared and the Back button closes it. */
export function openProject(id: string) {
  if (diveTarget() >= 0) return;
  window.history.pushState(null, "", addressOf(id));
  pushed = true;
  show(id, canDive);
}

export function closeProject() {
  if (diveTarget() < 0) return;
  if (pushed) {
    // The address changes a moment later, which must not reopen anything.
    pushed = false;
    window.history.back();
  } else window.history.replaceState(null, "", addressOf(null));
  hide();
}

export type Turn = "previous" | "next";
let turns = 0;

/**
 * Moves to another project's page without leaving the first one in the history. The pages slide
 * past each other, or change at once with reduced motion and in browsers without view transitions.
 */
export function changeProject(id: string, turn: Turn) {
  const change = () => {
    window.history.replaceState(null, "", addressOf(id));
    show(id, false);
  };
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change();
    return;
  }
  const root = document.documentElement;
  root.dataset.turn = turn;
  turns += 1;
  const mine = turns;
  const { finished } = document.startViewTransition(() => flushSync(change));
  // A quick second press replaces the first turn, which must not end the second one's styles.
  void finished.finally(() => mine === turns && delete root.dataset.turn);
}

/** Follows the address: a shared link when the page loads, then the Back and Forward buttons. */
export function followAddress() {
  const read = () => {
    const id = new URL(window.location.href).searchParams.get("project");
    if (id && projects.some((project) => project.id === id)) {
      if (id !== state.id || state.phase === "closing") show(id, false);
    } else {
      pushed = false;
      hide();
    }
  };
  read();
  window.addEventListener("popstate", read);
  return () => window.removeEventListener("popstate", read);
}

const initial: State = { id: null, phase: "closing" };
export const useProject = () => useSyncExternalStore(subscribe, () => state, () => initial);
