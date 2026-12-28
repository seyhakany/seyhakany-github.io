"use client";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { BrandMark } from "@/components/brand/BrandMark";
import { toggleLanguage, useContent, useLanguage } from "@/components/language/languageStore";
import { toggleTheme, useThemeName } from "@/components/theme/themeStore";
import { Glass } from "@/components/ui/Glass";
import { SectionNav } from "./SectionNav";
import styles from "./TitleBar.module.css";

/** Floating glass navigation. Its coloured dots echo the window buttons in the scene. */
export function TitleBar() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 34 });

  return (
    <motion.header
      className={styles.bar}
      initial={{ y: "-120%" }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
      data-reveal
    >
      <Glass radius={26} bezel={14} snow>
        <nav aria-label="Main" className={styles.nav}>
          <a href="#home" className={styles.brand} aria-label="Seyhakany Chheng, back to top">
            <span data-brand-home>
              <BrandMark />
            </span>
          </a>
          <SectionNav />
        </nav>
      </Glass>
      <Glass radius={26} bezel={14} snow>
        <div className={styles.controls}>
          <LanguageToggle />
          <ThemeToggle />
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

function LanguageToggle() {
  const { text } = useContent();
  const other = useLanguage() === "en" ? "km" : "en";
  return (
    <motion.button
      type="button"
      className={`${styles.toggle} ${styles.language}`}
      onClick={(event) => toggleLanguage(event.currentTarget)}
      whileTap={{ scale: 0.9 }}
      lang={other}
      aria-label={text.otherLanguage}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={other}
          initial={{ rotateY: -180, scale: 0.4, opacity: 0 }}
          animate={{ rotateY: 0, scale: 1, opacity: 1 }}
          exit={{ rotateY: 180, scale: 0.4, opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {text.otherLanguageShort}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

function ThemeToggle() {
  const theme = useThemeName();
  const { text } = useContent();
  return (
    <motion.button
      type="button"
      className={styles.toggle}
      onClick={(event) => toggleTheme(event.currentTarget)}
      whileTap={{ scale: 0.9 }}
      aria-label={theme === "dark" ? text.toLight : text.toDark}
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
