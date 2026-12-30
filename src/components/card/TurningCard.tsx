"use client";
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform, type PanInfo } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { supportsWebGL } from "@/experience/quality/tiers";
import type { CardScene } from "./card3d/createCardScene";
import { CardFace, FrontArt, FrontLight } from "./CardFaces";
import styles from "./card.module.css";
import { usePhoneTilt } from "./usePhoneTilt";

const TILT = { stiffness: 180, damping: 20, mass: 0.6 };
/** Degrees turned per pixel dragged. */
const DRAG = 0.5;
/** The flat card's entrance, which the 3D card must not cut short. Matches the CSS. */
const DEAL_MS = 1100;

/**
 * The card itself. Tap it, drag it round, tilt the phone, or use the button below, which also works from
 * the keyboard. It starts as a flat drawing and becomes a 3D object once three.js has loaded.
 */
export function TurningCard({ back }: { back: ReactNode }) {
  const calm = useReducedMotion();
  /** Half turns made so far. Even numbers show the front. */
  const [halves, setHalves] = useState(0);
  const [solid, setSolid] = useState(false);
  const turn = useMotionValue(0);
  const leanX = useSpring(0, TILT);
  const leanY = useSpring(0, TILT);
  const rotateY = useTransform(() => turn.get() + leanY.get());
  const shadowWidth = useTransform(() => Math.max(0.12, Math.abs(Math.cos((rotateY.get() * Math.PI) / 180))));
  const dragged = useRef(false);
  const holder = useRef<HTMLDivElement>(null);
  const light = useRef<SVGLinearGradientElement>(null);
  const scene = useRef<CardScene>(null);

  const show = () => {
    scene.current?.turn(leanX.get(), rotateY.get());
    // Without 3D, a band of light crosses the mark as the card turns.
    light.current?.setAttribute("gradientTransform", `translate(${rotateY.get() * 2.6 + leanX.get()} 0)`);
  };
  useMotionValueEvent(rotateY, "change", show);
  useMotionValueEvent(leanX, "change", show);

  const tilt = usePhoneTilt(calm === false, (lean) => {
    leanX.set(lean.rotateX);
    leanY.set(lean.rotateY);
  });

  useEffect(() => {
    const place = holder.current;
    if (!place || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !supportsWebGL()) return;
    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    let gone = false;
    const remove = () => {
      if (gone) return;
      gone = true;
      scene.current?.dispose();
      scene.current = null;
      canvas.remove();
      setSolid(false);
    };
    const build = async () => {
      try {
        const [{ createCardScene }] = await Promise.all([
          import("./card3d/createCardScene"),
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, DEAL_MS)),
        ]);
        const [front, reverse] = place.querySelectorAll("svg");
        if (gone) return;
        place.append(canvas);
        scene.current = createCardScene(canvas, { front, back: reverse }, remove);
        scene.current.turn(leanX.get(), rotateY.get());
        setSolid(true);
      } catch {
        // The flat card stays.
        remove();
      }
    };
    void build();
    return remove;
  }, [leanX, rotateY]);

  const turnTo = (next: number) => {
    setHalves(next);
    if (calm) turn.set(next * 180);
    else animate(turn, next * 180, { type: "spring", stiffness: 90, damping: 16 });
  };
  const lean = (event: PointerEvent<HTMLElement>) => {
    if (calm || event.pointerType === "touch") return;
    const box = event.currentTarget.getBoundingClientRect();
    leanY.set(((event.clientX - box.left) / box.width - 0.5) * 36);
    leanX.set(((event.clientY - box.top) / box.height - 0.5) * -26);
  };
  const settle = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    leanX.set(0);
    leanY.set(0);
  };
  const endDrag = (_: unknown, { offset, velocity }: PanInfo) => {
    const moved = (offset.x + velocity.x * 0.2) * DRAG;
    turnTo(halves + (Math.abs(moved) > 45 ? Math.sign(moved) : 0));
  };

  return (
    <>
      <motion.div
        ref={holder}
        className={`${styles.turner} ${solid ? styles.solid : ""}`}
        aria-hidden
        data-card-3d={solid || undefined}
        onPointerDown={() => {
          dragged.current = false;
        }}
        onPointerMove={lean}
        onPointerLeave={settle}
        onPanStart={() => {
          dragged.current = true;
        }}
        onPan={(_, { offset }) => !calm && turn.set(halves * 180 + offset.x * DRAG)}
        onPanEnd={endDrag}
        onClick={() => {
          if (!dragged.current) turnTo(halves + 1);
          dragged.current = false;
        }}
      >
        <motion.span className={styles.shadow} style={{ scaleX: shadowWidth }} />
        <span className={styles.deal}>
          <motion.span className={styles.card} style={{ rotateX: leanX, rotateY }} data-side={halves % 2 ? "back" : "front"}>
            <span className={styles.face}>
              <CardFace>
                <FrontArt id="card-live" light={<FrontLight fill="url(#card-light)" />} />
                <linearGradient ref={light} id="card-light" x1="0" y1="0" x2="60" y2="60" gradientUnits="userSpaceOnUse">
                  <stop offset=".3" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset=".5" stopColor="#ffffff" stopOpacity=".5" />
                  <stop offset=".7" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
              </CardFace>
            </span>
            <span className={`${styles.face} ${styles.back}`}>{back}</span>
          </motion.span>
        </span>
      </motion.div>
      <div className={styles.controls}>
        <button type="button" className={styles.turn} onClick={() => turnTo(halves + 1)}>
          Turn the card over
        </button>
        {tilt.state === "ask" && (
          <button type="button" className={styles.turn} onClick={tilt.ask}>
            Tilt with my phone
          </button>
        )}
        <span role="status">{tilt.state === "denied" && "Motion is off. Drag the card instead."}</span>
      </div>
    </>
  );
}
