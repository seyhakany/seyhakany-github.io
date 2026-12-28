"use client";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { useState } from "react";
import { BrandMark } from "@/components/brand/BrandMark";
import { useStage } from "@/components/StageProvider";
import { useTheme } from "@/components/ThemeProvider";
import { Glass } from "@/components/ui/Glass";
import { classicHref, navigation, type NavigationId } from "@/content/site";
import { ABOUT, CONTACT, FIRST_PROJECT } from "@/experience/stages";
import styles from "./TitleBar.module.css";

function sectionAt(stage: number): NavigationId {
  if (stage < FIRST_PROJECT - 0.5) return "home";
  if (stage < ABOUT - 0.5) return "projects";
  if (stage < CONTACT - 0.5) return "about";
  return "contact";
}

/** Floating glass navigation. Its coloured dots echo the window buttons in the scene. */
export function TitleBar() {
  const stage = useStage();
  const [active, setActive] = useState<NavigationId>("home");
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 34 });
  useMotionValueEvent(stage, "change", (value) => setActive(sectionAt(value)));

  return (
    <motion.header
      className={styles.bar}
      initial={{ y: "-120%" }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
      data-reveal
    >
      <Glass radius={26} bezel={14}>
        <nav aria-label="Main" className={styles.nav}>
          <a href="#home" className={styles.brand} aria-label="Seyhakany Chheng, back to top">
            <span data-brand-home>
              <BrandMark />
            </span>
          </a>
          <ul className={styles.list}>
            {navigation.map(({ id, label, color }) => (
              <li key={id} data-section={id}>
                <a
                  href={`#${id}`}
                  className={styles.link}
                  aria-current={active === id ? "true" : undefined}
                >
                  {active === id && (
                    <motion.span
                      layoutId="active-section"
                      className={styles.indicator}
                      transition={{ type: "spring", stiffness: 380, damping: 34 }}
                    />
                  )}
                  <span className={styles.dot} style={{ background: color }} />
                  <span className={styles.label}>{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </Glass>
      <Glass radius={26} bezel={14}>
        <div className={styles.tools}>
          <ThemeToggle />
          <a href={classicHref} className={styles.classic} aria-label="Classic version">
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M4 9.5h13.5M14 5.5l4 4-4 4M20 14.5H6.5M10 10.5l-4 4 4 4" />
            </svg>
            <span>Classic version</span>
          </a>
        </div>
      </Glass>
      <motion.div className={styles.progress} style={{ scaleX: progress }} aria-hidden />
    </motion.header>
  );
}

const icons = {
  dark: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z",
  light:
    "M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8",
};

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <motion.button
      type="button"
      className={styles.toggle}
      onClick={toggleTheme}
      whileTap={{ scale: 0.9 }}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.svg
          key={theme}
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ opacity: 0, rotate: -50 }}
          animate={{ opacity: 1, rotate: 0 }}
          exit={{ opacity: 0, rotate: 50 }}
          transition={{ duration: 0.15 }}
          aria-hidden
        >
          <path d={icons[theme === "dark" ? "light" : "dark"]} />
        </motion.svg>
      </AnimatePresence>
    </motion.button>
  );
}
