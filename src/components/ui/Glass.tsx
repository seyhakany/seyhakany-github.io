"use client";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import { useId, useRef, type ReactNode } from "react";
import styles from "./Glass.module.css";
import { LensFilter, useLens } from "./Lens";

type GlassProps = {
  children: ReactNode;
  className?: string;
  /** Corner radius in pixels. */
  radius?: number;
  /** Width of the bent edge in pixels. */
  bezel?: number;
  /** Whether snow settles on it in winter. */
  snow?: boolean;
};

/** A sheet of glass: it frosts and tints what is behind it and bends it along the edges. */
export function Glass({ children, className = "", radius = 28, bezel = 22, snow }: GlassProps) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const lens = useLens(ref, radius, bezel);
  const glintX = useMotionValue(20);
  const glintY = useMotionValue(0);
  const glint = useMotionTemplate`radial-gradient(18rem circle at ${glintX}% ${glintY}%, var(--glass-glint), transparent 70%)`;

  return (
    <div
      ref={ref}
      className={`${styles.glass} ${className}`}
      style={{ borderRadius: radius }}
      data-snow={snow ? "" : undefined}
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return;
        const box = event.currentTarget.getBoundingClientRect();
        glintX.set(((event.clientX - box.left) / box.width) * 100);
        glintY.set(((event.clientY - box.top) / box.height) * 100);
      }}
    >
      {lens && <LensFilter id={id} lens={lens} bend={bezel * 3.4} />}
      <div
        className={styles.sheet}
        style={lens ? { backdropFilter: `url("#${id}")` } : undefined}
        aria-hidden
      />
      <motion.div className={styles.glint} style={{ background: glint }} aria-hidden />
      <div className={styles.content}>{children}</div>
    </div>
  );
}
