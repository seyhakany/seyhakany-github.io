"use client";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { useContent } from "@/components/language/languageStore";
import styles from "./ui.module.css";

const SPRING = { stiffness: 260, damping: 22, mass: 0.6 };

/** A link that leans towards the pointer and presses in when used. */
export function ActionLink({ href, children, primary = false, describes }: {
  href: string;
  children: ReactNode;
  primary?: boolean;
  /** Extra words for screen readers when the visible label needs context. */
  describes?: string;
}) {
  const { text } = useContent();
  const isEmail = href.startsWith("mailto:");
  const reducedMotion = useReducedMotion();
  const x = useSpring(useMotionValue(0), SPRING);
  const y = useSpring(useMotionValue(0), SPRING);

  const lean = (event: PointerEvent<HTMLAnchorElement>) => {
    if (reducedMotion || event.pointerType === "touch") return;
    const box = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - box.left - box.width / 2) * 0.22);
    y.set((event.clientY - box.top - box.height / 2) * 0.3);
  };
  const settle = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.a
      className={primary ? styles.primaryAction : styles.action}
      href={href}
      target={isEmail ? undefined : "_blank"}
      rel={isEmail ? undefined : "noopener noreferrer"}
      style={{ x, y }}
      whileTap={{ scale: 0.96 }}
      onPointerMove={lean}
      onPointerLeave={settle}
    >
      {children}
      <span className="visually-hidden">
        {describes ? ` ${describes}` : ""}
        {isEmail ? "" : ` ${text.newTab}`}
      </span>
    </motion.a>
  );
}
