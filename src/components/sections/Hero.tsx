"use client";
import { motion } from "motion/react";
import { ActionLink } from "@/components/ui/ActionLink";
import { MaskedText } from "@/components/ui/Reveal";
import { person } from "@/content/portfolio";
import { resumeHref } from "@/content/site";
import { HOME } from "@/experience/stages";
import styles from "./sections.module.css";

const enter = (delay: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay },
  "data-reveal": true,
});

export function Hero() {
  return (
    <section id="home" data-stage={HOME} className={styles.hero}>
      <div className={styles.heroText} data-text>
        <h1 className={styles.name}>
          <MaskedText text={person.name} immediate />
        </h1>
        <motion.p className={styles.role} {...enter(0.3)}>
          {person.role} building interfaces piece by piece.
        </motion.p>
        <motion.ul className={styles.heroFacts} {...enter(0.36)}>
          {person.facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </motion.ul>
        <motion.div className={styles.actions} {...enter(0.42)}>
          <ActionLink href={resumeHref} primary>
            View résumé
          </ActionLink>
          <a href="#projects" className={styles.plainLink}>
            See projects
          </a>
        </motion.div>
      </div>
    </section>
  );
}
