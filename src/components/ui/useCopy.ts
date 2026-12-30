"use client";
import { useEffect, useRef, useState } from "react";

export type CopyState = "idle" | "copied" | "failed";

/** Copies text and reports the outcome for a moment. `copy` answers whether it worked. */
export function useCopy(text: string) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    let next: CopyState = "copied";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      next = "failed";
    }
    setState(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2500);
    return next === "copied";
  };
  return { state, copy };
}

export const copyLabels: Record<CopyState, string> = {
  idle: "Copy email",
  copied: "Email copied",
  failed: "Couldn’t copy",
};
