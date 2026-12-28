"use client";
import { useEffect, useState } from "react";
import { classicHref, newVersionHref } from "@/content/site";
import styles from "./VersionToggle.module.css";

const versions = [
  { id: "classic", label: "Classic", name: "Classic version", href: classicHref },
  { id: "new", label: "New", name: "New version", href: newVersionHref },
] as const;

/** Movements shorter than this, in pixels, do not count as scrolling. */
const SLACK = 8;

/** True after scrolling down, until the visitor scrolls back up. */
function useScrolledDown() {
  const [down, setDown] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const follow = () => {
      const y = Math.max(0, window.scrollY);
      if (y < 80) setDown(false);
      else if (Math.abs(y - last) < SLACK) return;
      else setDown(y > last);
      last = y;
    };
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, []);
  return down;
}

/** The switch between the two versions, in the same place on both. On phones it shrinks while reading. */
export function VersionToggle({ current }: { current: "classic" | "new" }) {
  const compact = useScrolledDown();
  return (
    <nav className={styles.toggle} data-compact={compact || undefined} aria-label="Portfolio version">
      {versions.map(({ id, label, name, href }) =>
        id === current ? (
          <span key={id} className={`${styles.option} ${styles.current}`} aria-current="page">
            {label}
          </span>
        ) : (
          <a key={id} className={styles.option} href={href} aria-label={name} data-switch-version>
            {label}
          </a>
        ),
      )}
    </nav>
  );
}
