"use client";
import { useMotionValueEvent } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useStage } from "@/components/StageProvider";
import { useContent } from "@/components/language/languageStore";
import { Glass } from "@/components/ui/Glass";
import { projects } from "@/content/portfolio";
import { FIRST_PROJECT } from "@/experience/stages";
import styles from "./ProjectMenu.module.css";

const nearest = (stage: number) =>
  Math.min(projects.length - 1, Math.max(0, Math.round(stage) - FIRST_PROJECT));

/** Stays under the title bar while the projects are on screen, and jumps to any of them. */
export function ProjectMenu() {
  const stage = useStage();
  const { navigation } = useContent();
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  useMotionValueEvent(stage, "change", (value) => setActive(nearest(value)));

  // Keeps the current project in the middle of the row where the row is wider than the screen.
  useEffect(() => {
    const row = list.current;
    const item = row?.children[active] as HTMLElement | undefined;
    if (!row || !item) return;
    row.scrollLeft = item.offsetLeft + item.offsetWidth / 2 - row.clientWidth / 2;
  }, [active]);

  return (
    <div className={styles.track}>
      <nav className={styles.menu} aria-label={navigation.projects}>
        <Glass className={styles.sheet} radius={22} bezel={12}>
          <ul className={styles.list} ref={list}>
            {projects.map(({ id, name }, index) => (
              <li key={id}>
                <a href={`#${id}`} aria-current={index === active ? "true" : undefined}>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </Glass>
      </nav>
    </div>
  );
}
