"use client";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createRefractionMap } from "./refraction";
import styles from "./Glass.module.css";

type Lens = { width: number; height: number; map: string };

type GlassProps = {
  children: ReactNode;
  className?: string;
  /** Corner radius in pixels. */
  radius?: number;
  /** Width of the bent edge in pixels. */
  bezel?: number;
};

/** Only Chromium applies SVG filters to what is behind an element. Others get frosted glass. */
const canRefract = () => "userAgentData" in navigator;

/** A sheet of glass: it frosts and tints what is behind it and bends it along the edges. */
export function Glass({ children, className = "", radius = 28, bezel = 22 }: GlassProps) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const [lens, setLens] = useState<Lens | null>(null);
  const glintX = useMotionValue(20);
  const glintY = useMotionValue(0);
  const glint = useMotionTemplate`radial-gradient(18rem circle at ${glintX}% ${glintY}%, var(--glass-glint), transparent 70%)`;

  useEffect(() => {
    const element = ref.current;
    if (!element || !canRefract()) return;
    let timer = 0;
    const measure = () => {
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      if (!width || !height) return;
      const map = createRefractionMap(width, height, radius, bezel);
      setLens(map ? { width, height, map } : null);
    };
    const observer = new ResizeObserver(() => {
      // Wait for expanding content to settle before redrawing the edge.
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 120);
    });
    observer.observe(element);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [bezel, radius]);

  return (
    <div
      ref={ref}
      className={`${styles.glass} ${className}`}
      style={{ borderRadius: radius }}
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return;
        const box = event.currentTarget.getBoundingClientRect();
        glintX.set(((event.clientX - box.left) / box.width) * 100);
        glintY.set(((event.clientY - box.top) / box.height) * 100);
      }}
    >
      {lens && (
        <svg className={styles.filter} aria-hidden>
          <filter
            id={id}
            x="0"
            y="0"
            width={lens.width}
            height={lens.height}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={lens.map}
              x="0"
              y="0"
              width={lens.width}
              height={lens.height}
              preserveAspectRatio="none"
              result="map"
            />
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="frosted" />
            <feDisplacementMap
              in="frosted"
              in2="map"
              scale={-bezel * 3.4}
              xChannelSelector="R"
              yChannelSelector="G"
              result="bent"
            />
            <feColorMatrix in="bent" type="saturate" values="1.5" />
          </filter>
        </svg>
      )}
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
