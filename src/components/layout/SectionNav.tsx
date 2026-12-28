"use client";
import { useMotionValueEvent } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useStage } from "@/components/StageProvider";
import { useContent } from "@/components/language/languageStore";
import glass from "@/components/ui/Glass.module.css";
import { LensFilter, useLens } from "@/components/ui/Lens";
import { useGlassDrag } from "@/components/ui/useGlassDrag";
import { navigation, type NavigationId } from "@/content/site";
import { ABOUT, CONTACT, FIRST_PROJECT } from "@/experience/stages";
import styles from "./TitleBar.module.css";

/** How long the highlight waits at a chosen section while the page scrolls there. */
const TRAVEL = 1600;

function sectionAt(stage: number): NavigationId {
  if (stage < FIRST_PROJECT - 0.5) return "home";
  if (stage < ABOUT - 0.5) return "projects";
  if (stage < CONTACT - 0.5) return "about";
  return "contact";
}

/** The page's sections. The highlight behaves like the version switch: it lifts, slides and drags. */
export function SectionNav() {
  const stage = useStage();
  const { navigation: labels } = useContent();
  const list = useRef<HTMLUListElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const filter = useId();
  const lens = useLens(drop, 20, 14);
  const [active, setActive] = useState<NavigationId>("home");
  // Where the visitor is dragging to or has asked to go, ahead of the page itself.
  const [target, setTarget] = useState<NavigationId | null>(null);
  const timer = useRef(0);
  useMotionValueEvent(stage, "change", (value) => setActive(sectionAt(value)));
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const highlighted = navigation.findIndex(({ id }) => id === (target ?? active));
  const items = () => Array.from(list.current?.children ?? []) as HTMLElement[];

  const head = (id: NavigationId) => {
    setTarget(id);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setTarget(null), TRAVEL);
  };
  const { lifted, handlers } = useGlassDrag({
    drop,
    items,
    chosen: highlighted,
    onHover: (index) => {
      window.clearTimeout(timer.current);
      setTarget(navigation[index].id);
    },
    onDrop: (index) => items()[index].querySelector("a")?.click(),
    onCancel: () => setTarget(null),
  });

  useLayoutEffect(() => {
    const row = list.current;
    const element = drop.current;
    if (!row || !element) return;
    const place = () => {
      const item = row.children[highlighted] as HTMLElement;
      // On phones the logo stands in for the first item, so there is nothing to highlight.
      element.style.setProperty("opacity", item.offsetWidth ? "1" : "0");
      if (!item.offsetWidth) return;
      element.style.setProperty("--x", `${item.offsetLeft - element.offsetLeft}px`);
      element.style.setProperty("width", `${item.offsetWidth}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(row);
    return () => observer.disconnect();
  }, [highlighted]);

  return (
    <div className={styles.sections} {...handlers}>
      {lens && <LensFilter id={filter} lens={lens} bend={12} frost={0.3} saturation={1.2} />}
      <span
        ref={drop}
        className={`${styles.indicator} ${glass.lens}`}
        data-lifted={lifted || undefined}
        style={{ backdropFilter: lifted && lens ? `url("#${filter}")` : undefined }}
        aria-hidden
      />
      <ul className={styles.list} ref={list}>
        {navigation.map(({ id, color }) => (
          <li key={id} data-section={id}>
            <a
              href={`#${id}`}
              className={styles.link}
              aria-current={active === id ? "true" : undefined}
              draggable={false}
              onClick={() => head(id)}
            >
              <span className={styles.dot} style={{ background: color }} />
              <span className={styles.label}>{labels[id]}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
