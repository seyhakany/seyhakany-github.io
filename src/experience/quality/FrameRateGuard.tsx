"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";

const SAMPLE_SECONDS = 1.5;
const SLOWEST_ACCEPTABLE_FPS = 42;

/** Lowers resolution first, then asks for a lower tier, when frames take too long. */
export function FrameRateGuard({ onStruggling }: { onStruggling: () => void }) {
  const setDpr = useThree((state) => state.setDpr);
  const sample = useRef({ frames: 0, seconds: 0, settled: false });

  useFrame(({ viewport }, delta) => {
    const current = sample.current;
    // A long gap means the tab was hidden or the page was busy, not that rendering is slow.
    if (delta > 0.4) return;
    current.frames += 1;
    current.seconds += delta;
    if (current.seconds < SAMPLE_SECONDS) return;
    const fps = current.frames / current.seconds;
    current.frames = 0;
    current.seconds = 0;
    // The first sample includes shader compilation.
    if (!current.settled) {
      current.settled = true;
      return;
    }
    if (fps >= SLOWEST_ACCEPTABLE_FPS) return;
    if (viewport.dpr > 1) setDpr(Math.max(1, viewport.dpr - 0.25));
    else onStruggling();
  });
  return null;
}
