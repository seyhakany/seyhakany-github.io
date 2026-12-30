"use client";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

/** Counts up to a number once, when it scrolls into view. The page is built with the final number. */
export function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (!element || reducedMotion) return;
    let waiting = false;
    let stop: (() => void) | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          // Only starts over out of sight, so a number that is already being read never jumps.
          if (!waiting) element.textContent = "0";
          waiting = true;
          return;
        }
        observer.disconnect();
        if (!waiting) return;
        const count = animate(0, to, {
          duration: 1.1,
          ease: "easeOut",
          onUpdate: (value) => {
            element.textContent = String(Math.round(value));
          },
        });
        stop = () => count.stop();
      },
      { threshold: 0.6 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      stop?.();
      element.textContent = String(to);
    };
  }, [reducedMotion, to]);

  return <span ref={ref}>{to}</span>;
}
