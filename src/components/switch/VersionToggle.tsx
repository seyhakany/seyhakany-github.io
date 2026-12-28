"use client";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { useContent } from "@/components/language/languageStore";
import glass from "@/components/ui/Glass.module.css";
import { LensFilter, useLens } from "@/components/ui/Lens";
import { useGlassDrag } from "@/components/ui/useGlassDrag";
import { classicHref, newVersionHref } from "@/content/site";
import styles from "./VersionToggle.module.css";

const versions = [
  { id: "classic", href: classicHref },
  { id: "new", href: newVersionHref },
] as const;

type VersionId = (typeof versions)[number]["id"];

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

/**
 * The switch between the two versions, in the same place on both. It follows the glass controls
 * of iOS 27: frosted glass that is light or dark like the page, and a selection that lifts into a
 * clear lens when touched and can be dragged. On phones it shrinks while reading.
 */
export function VersionToggle({ current }: { current: VersionId }) {
  const { text } = useContent();
  const labels = { classic: text.classic, new: text.newVersion };
  const names = { classic: text.classicName, new: text.newName };
  const bar = useRef<HTMLElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const barFilter = useId();
  const dropFilter = useId();
  const barLens = useLens(bar, 32, 12);
  const dropLens = useLens(drop, 24, 16);
  const compact = useScrolledDown();
  const [chosen, setChosen] = useState(current);
  const { lifted, handlers } = useGlassDrag({
    drop,
    items: () => Array.from(bar.current?.querySelectorAll<HTMLElement>("[data-option]") ?? []),
    chosen: versions.findIndex(({ id }) => id === chosen),
    onHover: (index) => setChosen(versions[index].id),
    onDrop: (index) => {
      if (versions[index].id !== current) link.current?.click();
    },
    onCancel: () => setChosen(current),
  });

  // The browser's Back button can bring this page back as it was left.
  useEffect(() => {
    const reset = () => setChosen(current);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, [current]);

  const choose = (event: MouseEvent, id: VersionId) => {
    const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (!opensElsewhere) setChosen(id);
  };

  return (
    <nav
      ref={bar}
      className={styles.toggle}
      data-compact={compact || undefined}
      data-chosen={chosen}
      data-lifted={lifted || undefined}
      aria-label="Portfolio version"
      data-snow=""
      {...handlers}
    >
      {barLens && <LensFilter id={barFilter} lens={barLens} bend={34} frost={7} saturation={1.8} />}
      {dropLens && <LensFilter id={dropFilter} lens={dropLens} bend={15} frost={0.3} saturation={1.2} />}
      <span
        className={styles.glass}
        style={barLens ? { backdropFilter: `url("#${barFilter}")` } : undefined}
        aria-hidden
      />
      <span
        ref={drop}
        className={`${styles.drop} ${glass.lens}`}
        data-lifted={lifted || undefined}
        style={lifted && dropLens ? { backdropFilter: `url("#${dropFilter}")` } : undefined}
        aria-hidden
      />
      {versions.map(({ id, href }) =>
        id === current ? (
          <span
            key={id}
            className={`${styles.option} ${styles.current}`}
            data-option
            data-chosen={id === chosen || undefined}
            aria-current="page"
          >
            {labels[id]}
          </span>
        ) : (
          <a
            key={id}
            ref={link}
            className={styles.option}
            data-option
            data-chosen={id === chosen || undefined}
            href={href}
            aria-label={names[id]}
            draggable={false}
            onClick={(event) => choose(event, id)}
            data-switch-version
          >
            {labels[id]}
          </a>
        ),
      )}
    </nav>
  );
}
