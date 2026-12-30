"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { BrandMark } from "@/components/brand/BrandMark";
import { useContent } from "@/components/language/languageStore";
import { NameWriter } from "@/components/writing/NameWriter";
import { ActionLink } from "@/components/ui/ActionLink";
import { CopyEmail } from "@/components/ui/CopyEmail";
import { MaskedText, Reveal } from "@/components/ui/Reveal";
import { person } from "@/content/portfolio";
import { cardHref, resumeHref } from "@/content/site";
import { CONTACT } from "@/experience/stages";
import styles from "./sections.module.css";

const neverChanges = () => () => undefined;
/** Left out of the built page, which may be read in a later year than it was made. */
const useYear = () => useSyncExternalStore(neverChanges, () => String(new Date().getFullYear()), () => "");

export function Contact() {
  const year = useYear();
  const { text } = useContent();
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
          <MaskedText text={text.contactTitle} />
        </h2>
        <Reveal>
          <p>{text.contactBefore}
            {person.email}
            {text.contactAfter}</p>
          <div className={styles.actions}>
            <ActionLink href={`mailto:${person.email}`} primary>
              {text.emailMe}
            </ActionLink>
            <CopyEmail email={person.email} />
            <ActionLink href={person.links.linkedIn}>LinkedIn</ActionLink>
            <ActionLink href={resumeHref}>{text.resume}</ActionLink>
            <ActionLink href={cardHref}>{text.nameCard}</ActionLink>
            <ActionLink href={person.links.github}>GitHub</ActionLink>
            <ActionLink href={person.links.facebook}>Facebook</ActionLink>
          </div>
          <NameWriter />
        </Reveal>
      </div>
      <footer className={styles.footer}>
        <BrandMark className={styles.footerMark} />
        <span>
          © {year} {person.name}
        </span>
        <Link href="/identity">{text.guidelines}</Link>
      </footer>
    </section>
  );
}
