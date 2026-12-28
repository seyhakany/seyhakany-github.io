"use client";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";
import styles from "./ui.module.css";

/** Fades content in as it enters the screen, tied to scroll in both directions. */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.86"] });
  const opacity = useTransform(scrollYProgress, [0.1, 1], [0, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [36, 0]);
  return (
    <motion.div ref={ref} className={className} style={{ opacity, y }} data-reveal>
      {children}
    </motion.div>
  );
}

const EASE = [0.2, 0.8, 0.2, 1] as const;

/** Uncovers a heading word by word from behind a mask. */
export function MaskedText({ text, delay = 0, immediate = false }: { text: string; delay?: number; immediate?: boolean }) {
  const visible = { y: "0%" };
  const words = text.split(" ");
  return (
    <motion.span
      // Other words uncover themselves anew, for example after a change of language.
      key={text}
      className={styles.masked}
      initial="hidden"
      {...(immediate
        ? { animate: "visible" }
        : { whileInView: "visible", viewport: { once: true, amount: 0.6 } })}
      transition={{ delayChildren: delay, staggerChildren: 0.08 }}
    >
      {words.map((word, index) => (
        <span key={index}>
          <span className={styles.mask}>
            <motion.span
              className={styles.word}
              data-reveal
              variants={{ hidden: { y: "110%" }, visible }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              {word}
            </motion.span>
          </span>
          {index < words.length - 1 && " "}
        </span>
      ))}
    </motion.span>
  );
}
