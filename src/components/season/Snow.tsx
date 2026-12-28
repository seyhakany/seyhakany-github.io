"use client";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useContent } from "@/components/language/languageStore";
import styles from "./Snow.module.css";
import { SnowField } from "./SnowField";
import { createShakeDetector, seasonAt } from "./season";

/** iPhones let a page feel movement only after the visitor agrees, which they are asked in answer to a tap. */
type AskingMotionEvent = { requestPermission?: () => Promise<"granted" | "denied"> };

const neverChanges = () => () => undefined;

/** Winter only: snow falls over the page and settles on its glass until it is shaken off. */
export function Snow() {
  // Unknown while the page is built, because it depends on the visitor's date.
  const winter = useSyncExternalStore(neverChanges, () => seasonAt(new Date()) === "winter", () => false);
  const reducedMotion = useReducedMotion();
  return winter && !reducedMotion ? <Snowfall /> : null;
}

function Snowfall() {
  const { text } = useContent();
  const canvas = useRef<HTMLCanvasElement>(null);
  const shake = useRef<(only?: HTMLElement) => void>(() => undefined);
  const listen = useRef<() => void>(() => undefined);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!canvas.current || !context) return;
    const field = new SnowField(canvas.current, context);
    const controller = new AbortController();
    const { signal } = controller;
    const root = document.documentElement;

    shake.current = (only) => {
      for (const element of field.shake(only)) {
        element.animate(
          { rotate: ["0deg", "-1.6deg", "1.4deg", "-0.9deg", "0.5deg", "0deg"], translate: ["0 0", "-4px 1px", "4px 0", "-3px 1px", "1px 0", "0 0"] },
          { duration: 480, easing: "ease-out" },
        );
      }
    };
    const feel = createShakeDetector(() => shake.current());
    let listening = false;
    listen.current = () => {
      if (listening) return;
      listening = true;
      window.addEventListener(
        "devicemotion",
        ({ accelerationIncludingGravity: force }) => force && feel(force.x ?? 0, force.y ?? 0, force.z ?? 0, performance.now()),
        { signal },
      );
    };
    const motion = window.DeviceMotionEvent as unknown as AskingMotionEvent | undefined;
    if (motion && !motion.requestPermission) listen.current();

    window.addEventListener("resize", () => field.resize(), { signal });
    window.addEventListener(
      "click",
      (event) => {
        const element = field.at(event.clientX, event.clientY);
        if (element) shake.current(element);
      },
      { signal },
    );

    let last = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      frame = requestAnimationFrame(draw);
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      // Hidden behind a project's page, or on a device that already struggles with the scene.
      if (root.hasAttribute("data-still") || document.querySelector("dialog[open]")) return;
      field.update(delta, root.dataset.theme === "light");
    });
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
    };
  }, []);

  const press = () => {
    shake.current();
    const motion = window.DeviceMotionEvent as unknown as AskingMotionEvent | undefined;
    motion
      ?.requestPermission?.()
      .then((answer) => answer === "granted" && listen.current())
      // Without permission the button and taps on the snow still work.
      .catch(() => undefined);
  };

  return (
    <>
      <canvas ref={canvas} className={styles.snow} aria-hidden />
      <button type="button" className={styles.button} onClick={press} aria-label={text.shake} title={text.shake}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 2.5v19M3.8 7.25l16.4 9.5M20.2 7.25 3.8 16.75M9.5 4.2 12 6.4l2.5-2.2M9.5 19.8l2.5-2.2 2.5 2.2M4.2 10.6l3.1-1-.6-3.2M19.8 13.4l-3.1 1 .6 3.2M19.8 10.6l-3.1-1 .6-3.2M4.2 13.4l3.1 1-.6 3.2" />
        </svg>
      </button>
    </>
  );
}
