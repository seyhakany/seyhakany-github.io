"use client";
import { useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";
import { Petals } from "./Petals";
import { Snowfall } from "./Snow";
import { seasonAt } from "./season";

const neverChanges = () => () => undefined;

/** Snow in winter and petals around Khmer New Year, for visitors who don't mind movement. */
export function Season() {
  // Unknown while the page is built, because it depends on the visitor's date.
  const season = useSyncExternalStore(neverChanges, () => seasonAt(new Date()), () => null);
  const reducedMotion = useReducedMotion();
  if (reducedMotion) return null;
  if (season === "winter") return <Snowfall />;
  if (season === "newYear") return <Petals />;
  return null;
}
