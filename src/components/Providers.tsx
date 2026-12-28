"use client";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { StageProvider } from "./StageProvider";
import { ThemeProvider } from "./ThemeProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <StageProvider>{children}</StageProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
