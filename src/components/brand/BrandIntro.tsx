"use client";

import { animate, motion, useAnimate } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo3D } from "./BrandLogo3D";
import { BrandMark } from "./BrandMark";
import styles from "./BrandIntro.module.css";
import type { LogoScene } from "./logo3d/createLogoScene";

const EASE = [0.65, 0, 0.15, 1] as const;
/** The page always opens after this long, whatever the graphics card is doing. */
const LIMIT = 5000;

/**
 * The loading animation. The 3D logo assembles, turns to face the visitor, is
 * swapped for the identical flat mark, and that mark flies to its place in the
 * navigation while the page appears behind it. Any input ends it at once.
 */
export function BrandIntro() {
  const [playing, setPlaying] = useState(false);
  const [solid, setSolid] = useState(true);
  const [overlay] = useAnimate<HTMLDivElement>();
  const mark = useRef<HTMLDivElement>(null);
  const scene = useRef<LogoScene | null>(null);
  const ended = useRef(false);

  const close = useCallback(() => {
    document.documentElement.dataset.intro = "done";
    setPlaying(false);
  }, []);

  const skip = useCallback(() => {
    if (ended.current || !overlay.current) return;
    ended.current = true;
    animate(overlay.current, { opacity: 0 }, { duration: 0.25 }).then(close);
  }, [close, overlay]);

  const land = useCallback(async () => {
    const target = document.querySelector("[data-brand-home]")?.getBoundingClientRect();
    const flat = mark.current;
    if (ended.current || !overlay.current || !flat || !target || !scene.current) return skip();
    scene.current.faceFront();
    await new Promise((resolve) => setTimeout(resolve, 420));
    if (ended.current || !scene.current || !overlay.current) return;

    const height = scene.current.markHeight();
    flat.style.height = `${height}px`;
    await animate(flat, { opacity: 1 }, { duration: 0.16 });
    if (ended.current || !overlay.current) return;
    ended.current = true;
    /* Unmounting the 3D logo frees its graphics context before the hero shows. */
    setSolid(false);
    const backdrop = overlay.current.querySelector("[data-backdrop]");
    if (backdrop) animate(backdrop, { opacity: 0 }, { duration: 0.55, delay: 0.12 });
    await animate(
      flat,
      {
        x: target.left + target.width / 2 - window.innerWidth / 2,
        y: target.top + target.height / 2 - window.innerHeight / 2,
        scale: target.height / height,
      },
      { duration: 0.7, ease: EASE },
    );
    close();
  }, [close, overlay, skip]);

  useEffect(() => {
    if (document.documentElement.dataset.intro !== "play") return;
    /* The attribute was set before React started, so it is read after hydration. */
    const start = requestAnimationFrame(() => setPlaying(true));
    return () => cancelAnimationFrame(start);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const listeners = new AbortController();
    for (const type of ["keydown", "pointerdown", "wheel", "touchmove"]) {
      window.addEventListener(type, skip, { signal: listeners.signal, passive: true });
    }
    const limit = setTimeout(skip, LIMIT);
    return () => {
      listeners.abort();
      clearTimeout(limit);
    };
  }, [playing, skip]);

  return (
    <div ref={overlay} className={styles.overlay} data-brand-intro>
      <div className={styles.backdrop} data-backdrop />
      {playing && (
        <>
          {solid && (
            <BrandLogo3D
              ref={scene}
              className={styles.stage}
              lazy={false}
              speed={1.35}
              onAssembled={land}
              onUnavailable={skip}
            />
          )}
          <div ref={mark} className={styles.mark}>
            <BrandMark />
          </div>
          <motion.button
            type="button"
            className={styles.skip}
            onClick={skip}
            initial={{ opacity: 0 }}
            animate={{ opacity: solid ? 1 : 0 }}
            transition={{ duration: 0.2, delay: solid ? 0.5 : 0 }}
          >
            Skip intro
          </motion.button>
        </>
      )}
    </div>
  );
}
