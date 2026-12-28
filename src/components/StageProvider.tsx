"use client";
import { transform, useMotionValue, useMotionValueEvent, useScroll, type MotionValue } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";

const StageContext = createContext<MotionValue<number> | null>(null);

/** Position between page sections: 2.5 is halfway from the third to the fourth. */
export function useStage() {
  const stage = useContext(StageContext);
  if (!stage) throw new Error("useStage must be used inside StageProvider");
  return stage;
}

/** Scroll offsets at which each `data-stage` section is centred on screen. */
function measureStages() {
  const sections = document.querySelectorAll<HTMLElement>("[data-stage]");
  return Array.from(sections, (section) => {
    const box = section.getBoundingClientRect();
    return Math.max(0, box.top + window.scrollY + box.height / 2 - window.innerHeight / 2);
  });
}

/**
 * The single source of scroll position. Both the page's animations and the 3D scene
 * read this value, so they stay in step in either direction.
 */
export function StageProvider({ children }: { children: ReactNode }) {
  const { scrollY } = useScroll();
  const stage = useMotionValue(0);
  const offsets = useRef<number[]>([]);

  const update = useCallback(
    (y: number) => {
      if (offsets.current.length < 2) return;
      stage.set(transform(y, offsets.current, offsets.current.map((_, index) => index)));
    },
    [stage],
  );
  useMotionValueEvent(scrollY, "change", update);

  useEffect(() => {
    const measure = () => {
      offsets.current = measureStages();
      update(window.scrollY);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [update]);

  return <StageContext value={stage}>{children}</StageContext>;
}
