"use client";
import { ActionLink } from "@/components/ui/ActionLink";
import { MaskedText, Reveal } from "@/components/ui/Reveal";
import { person } from "@/content/portfolio";
import { resumeHref } from "@/content/site";
import { CONTACT } from "@/experience/stages";
import styles from "./sections.module.css";

export function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className={styles.panel}
      data-stage={CONTACT}
      data-side="left"
    >
      <div className={styles.text} data-text>
        <h2 id="contact-title" className={styles.sectionTitle}>
          <MaskedText text="Let’s build something" />
        </h2>
        <Reveal>
          <p>Message me on LinkedIn, or read my résumé first.</p>
          <div className={styles.actions}>
            <ActionLink href={person.links.linkedIn} primary>
              LinkedIn
            </ActionLink>
            <ActionLink href={resumeHref}>Résumé</ActionLink>
            <ActionLink href={person.links.github}>GitHub</ActionLink>
            <ActionLink href={person.links.facebook}>Facebook</ActionLink>
          </div>
        </Reveal>
      </div>
      <footer className={styles.footer}>© {new Date().getFullYear()} {person.name}</footer>
    </section>
  );
}
