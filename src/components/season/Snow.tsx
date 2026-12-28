"use client";
import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useContent } from "@/components/language/languageStore";
import { currentVortex } from "@/components/theme/vortex";
import styles from "./Snow.module.css";
import { SnowField } from "./SnowField";
import { createShakeDetector, seasonAt } from "./season";

/** iPhones let a page feel movement only after the visitor agrees, which they are asked in answer to a tap. */
type AskingMotionEvent = { requestPermission?: () => Promise<"granted" | "denied"> };
const motionEvent = () => window.DeviceMotionEvent as unknown as AskingMotionEvent | undefined;

/** How long the answer to the first press stays on the screen, in milliseconds. */
const HINT_MS = 4000;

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
  const told = useRef(false);
  const [hint, setHint] = useState<"shakeNow" | "shakeOff" | null>(null);

  useEffect(() => {
    if (!hint) return;
    const timer = window.setTimeout(() => setHint(null), HINT_MS);
    return () => window.clearTimeout(timer);
  }, [hint]);

  /** Must run in answer to a tap. Without permission the button and taps on the snow still work. */
  const askForMotion = useCallback(() => {
    motionEvent()
      ?.requestPermission?.()
      .then((answer) => {
        if (answer !== "granted") setHint("shakeOff");
        else {
          listen.current();
          if (!told.current) setHint("shakeNow");
          told.current = true;
        }
      })
      .catch(() => undefined);
  }, []);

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
    const feel = createShakeDetector(() => {
      setHint(null);
      field.gust();
      shake.current();
    });
    let listening = false;
    listen.current = () => {
      if (listening) return;
      listening = true;
      window.addEventListener(
        "devicemotion",
        ({ accelerationIncludingGravity: force }) => {
          // Browsers may send an empty reading first, which would look like a phone without weight.
          if (force?.x == null || force.y == null || force.z == null) return;
          feel(force.x, force.y, force.z, performance.now());
        },
        { signal },
      );
    };
    const motion = motionEvent();
    if (motion && !motion.requestPermission) listen.current();
    // An iPhone that has agreed before may answer without another tap. Otherwise it refuses quietly.
    motion
      ?.requestPermission?.()
      .then((answer) => !signal.aborted && answer === "granted" && listen.current())
      .catch(() => undefined);

    window.addEventListener("resize", () => field.resize(), { signal });
    window.addEventListener(
      "click",
      (event) => {
        const element = field.at(event.clientX, event.clientY);
        if (!element) return;
        shake.current(element);
        askForMotion();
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
      field.update(delta, root.dataset.theme === "light", currentVortex());
    });
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
    };
  }, [askForMotion]);

  const press = () => {
    shake.current();
    askForMotion();
  };

  return (
    <>
      <canvas ref={canvas} className={styles.snow} aria-hidden />
      <p className={styles.hint} role="status">
        {hint && <span>{text[hint]}</span>}
      </p>
      <button type="button" className={styles.button} onClick={press} aria-label={text.shake} title={text.shake}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 2.5v19M3.8 7.25l16.4 9.5M20.2 7.25 3.8 16.75M9.5 4.2 12 6.4l2.5-2.2M9.5 19.8l2.5-2.2 2.5 2.2M4.2 10.6l3.1-1-.6-3.2M19.8 13.4l-3.1 1 .6 3.2M19.8 10.6l-3.1-1 .6-3.2M4.2 13.4l3.1 1-.6 3.2" />
        </svg>
      </button>
    </>
  );
}
