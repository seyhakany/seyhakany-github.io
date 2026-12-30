"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createTilt } from "./tilt";

type AskingEvent = { requestPermission?: () => Promise<"granted" | "denied"> };
const orientationEvent = () => window.DeviceOrientationEvent as unknown as AskingEvent | undefined;

/** "ask" means the phone may only share its tilt after a tap on a button, as iPhones do. */
export type TiltState = "none" | "ask" | "on" | "denied";

export function usePhoneTilt(enabled: boolean, onTilt: (lean: { rotateX: number; rotateY: number }) => void) {
  const [state, setState] = useState<TiltState>("none");
  const latest = useRef(onTilt);
  useEffect(() => {
    latest.current = onTilt;
  });

  useEffect(() => {
    if (!enabled || !window.matchMedia("(pointer: coarse)").matches) return;
    const event = orientationEvent();
    if (!event) return;
    const start = window.setTimeout(() => setState((now) => (now === "none" && event.requestPermission ? "ask" : now)));
    return () => window.clearTimeout(start);
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !window.matchMedia("(pointer: coarse)").matches) return;
    const tilt = createTilt();
    const listen = ({ alpha, beta, gamma, timeStamp }: DeviceOrientationEvent) => {
      if (beta === null || gamma === null) return;
      // Some browsers offer to ask but share the tilt anyway, so the first reading settles it.
      setState("on");
      latest.current(tilt(alpha ?? 0, beta, gamma, window.screen.orientation?.angle ?? 0, timeStamp));
    };
    window.addEventListener("deviceorientation", listen);
    return () => window.removeEventListener("deviceorientation", listen);
  }, [enabled]);

  const ask = useCallback(() => {
    orientationEvent()
      ?.requestPermission?.()
      .then((answer) => setState(answer === "granted" ? "on" : "denied"))
      .catch(() => setState("denied"));
  }, []);
  return { state, ask };
}
