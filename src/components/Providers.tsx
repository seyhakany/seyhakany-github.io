"use client";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { StageProvider } from "./StageProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <StageProvider>{children}</StageProvider>
    </MotionConfig>
  );
}
