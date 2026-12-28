"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { supportsWebGL } from "@/experience/quality/tiers";
import { BrandMark } from "./BrandMark";
import styles from "./BrandLogo3D.module.css";
import geometry from "./geometry.json";
import type { LogoScene } from "./logo3d/createLogoScene";
import type { Finish } from "./logo3d/finishes";

interface BrandLogo3DProps {
  finish?: Finish;
  orbit?: boolean;
  /** Radians of turn per viewport height scrolled. */
  scrollTurn?: number;
  speed?: number;
  /** Load three.js only when the logo comes near the viewport. */
  lazy?: boolean;
  onAssembled?: () => void;
  onUnavailable?: () => void;
  className?: string;
  ref?: Ref<LogoScene | null>;
}

/**
 * The animated SK logo. It loads three.js on demand and shows the flat mark
 * when WebGL is missing or fails.
 */
export function BrandLogo3D({
  finish = "brand",
  orbit = true,
  scrollTurn = 0,
  speed = 1,
  lazy = true,
  onAssembled,
  onUnavailable,
  className,
  ref,
}: BrandLogo3DProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<LogoScene | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef({ finish, orbit, onAssembled, onUnavailable });

  useEffect(() => {
    latest.current = { finish, orbit, onAssembled, onUnavailable };
  });
  useImperativeHandle<LogoScene | null, LogoScene | null>(ref, () => scene, [scene]);

  useEffect(() => {
    const container = frame.current;
    if (!container) return;
    /* A released context cannot be reused, so every mount gets its own canvas. */
    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    let created: LogoScene | null = null;
    let cancelled = false;

    const giveUp = () => {
      if (cancelled) return;
      cancelled = true;
      created?.dispose();
      canvas.remove();
      setScene(null);
      setFailed(true);
      latest.current.onUnavailable?.();
    };
    const load = async () => {
      if (!supportsWebGL()) return giveUp();
      try {
        const { createLogoScene } = await import("./logo3d/createLogoScene");
        if (cancelled) return;
        container.append(canvas);
        created = createLogoScene(canvas, {
          outlines: [geometry.s, geometry.k],
          finish: latest.current.finish,
          orbit: latest.current.orbit,
          scrollTurn,
          speed,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onAssembled: () => latest.current.onAssembled?.(),
          onLost: giveUp,
        });
        setScene(created);
      } catch {
        giveUp();
      }
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        void load();
      },
      { rootMargin: "200px" },
    );
    if (lazy) near.observe(container);
    else void load();

    return () => {
      cancelled = true;
      near.disconnect();
      created?.dispose();
      canvas.remove();
      setScene(null);
    };
  }, [lazy, scrollTurn, speed]);

  useEffect(() => scene?.setFinish(finish), [scene, finish]);
  useEffect(() => scene?.setOrbit(orbit), [scene, orbit]);

  return (
    <div ref={frame} className={`${styles.frame} ${className ?? ""}`} role="img" aria-label="The SK logo in 3D">
      {failed && <BrandMark className={styles.fallback} />}
    </div>
  );
}
