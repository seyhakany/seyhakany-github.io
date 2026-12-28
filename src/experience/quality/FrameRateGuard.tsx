"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";

const SAMPLE_SECONDS = 1.5;
const SLOWEST_ACCEPTABLE_FPS = 42;
/** Below this there is no usable GPU, and no setting will make movement smooth. */
const HOPELESS_FPS = 14;

/** Lowers resolution first, then asks for a lower tier. Gives up on movement if that is hopeless. */
export function FrameRateGuard({ onStruggling, onHopeless }: { onStruggling: () => void; onHopeless: () => void }) {
  const setDpr = useThree((state) => state.setDpr);
  const sample = useRef({ frames: 0, seconds: 0, settled: false });

  useFrame(({ viewport }, delta) => {
    const current = sample.current;
    // A very long gap means the tab was hidden, not that rendering is slow.
    if (delta > 2) return;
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
    if (fps < HOPELESS_FPS) {
      onHopeless();
      return;
    }
    if (fps >= SLOWEST_ACCEPTABLE_FPS) return;
    if (viewport.dpr > 1) setDpr(Math.max(1, viewport.dpr - 0.25));
    else onStruggling();
  });
  return null;
}
