"use client";
import Link from "next/link";
import { BrandMark } from "@/components/brand/BrandMark";
import { ActionLink } from "@/components/ui/ActionLink";
import { CopyEmail } from "@/components/ui/CopyEmail";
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
      className={`${styles.panel} ${styles.contact}`}
      data-stage={CONTACT}
      data-side="left"
    >
      <div className={styles.text} data-text>
        <h2 id="contact-title" className={styles.sectionTitle}>
          <MaskedText text="Let’s build something" />
        </h2>
        <Reveal>
          <p>Email me at {person.email}, or read my résumé first.</p>
          <div className={styles.actions}>
            <ActionLink href={`mailto:${person.email}`} primary>
              Email me
            </ActionLink>
            <CopyEmail email={person.email} />
            <ActionLink href={person.links.linkedIn}>LinkedIn</ActionLink>
            <ActionLink href={resumeHref}>Résumé</ActionLink>
            <ActionLink href={person.links.github}>GitHub</ActionLink>
            <ActionLink href={person.links.facebook}>Facebook</ActionLink>
          </div>
          <p className={`${styles.hint} ${styles.hintLine} ${styles.hintMoving}`}>Tap the 3D logo to break it</p>
        </Reveal>
      </div>
      <footer className={styles.footer}>
        <BrandMark className={styles.footerMark} />
        <span>
          © {new Date().getFullYear()} {person.name}
        </span>
        <Link href="/identity">Brand guidelines</Link>
      </footer>
    </section>
  );
}
