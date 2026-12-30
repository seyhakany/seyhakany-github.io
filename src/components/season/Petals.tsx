"use client";
import { useEffect, useRef } from "react";
import { currentVortex } from "@/components/theme/vortex";
import { PetalField } from "./PetalField";
import styles from "./Snow.module.css";

/** Khmer New Year: petals drift over the page. They only decorate, so there is nothing to press. */
export function Petals() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!canvas.current || !context) return;
    const field = new PetalField(canvas.current, context);
    const root = document.documentElement;
    const resize = () => field.resize();
    window.addEventListener("resize", resize);
    let last = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      frame = requestAnimationFrame(draw);
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      // Hidden behind a project's page, or on a device that already struggles with the scene.
      if (root.hasAttribute("data-still") || document.querySelector("dialog[open]")) return;
      field.update(delta, root.dataset.theme === "light", currentVortex());
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvas} className={styles.snow} data-petals aria-hidden />;
}
