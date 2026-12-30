import type { Metadata } from "next";
import { BackArt, CardFace } from "@/components/card/CardFaces";
import { PrintButton } from "@/components/card/PrintButton";
import { PrintSheet } from "@/components/card/PrintSheet";
import { TurningCard } from "@/components/card/TurningCard";
import styles from "@/components/card/card.module.css";
import { icons } from "@/components/card/icons";
import { qrPath } from "@/components/card/qr";
import { CARD, cardUrl, contacts, vcardName } from "@/content/card";
import { person } from "@/content/portfolio";
import { basePath, cardHref } from "@/content/site";

const description = `${person.role} in ${person.city}. Save my contact or find me online.`;
const image = {
  url: `${basePath}/brand/card/preview.png`,
  width: 1200,
  height: 630,
  alt: `The name card of ${person.name}, ${person.role.toLowerCase()}`,
};

export const metadata: Metadata = {
  title: "Name card",
  description,
  alternates: { canonical: cardUrl },
  // It shows a phone number, so it is for people who are given the link.
  robots: { index: false },
  openGraph: { url: cardUrl, title: person.name, description, images: [image] },
  twitter: { card: "summary_large_image", title: person.name, description, images: [image] },
};

export default function CardPage() {
  const qr = qrPath(cardUrl);
  return (
    <>
      <main lang="en" className={styles.page}>
        <div className={styles.stage}>
          <TurningCard
            back={
              <CardFace>
                <BackArt qr={qr} />
              </CardFace>
            }
          />
        </div>
        <div className={styles.details}>
          <h1>{person.name}</h1>
          <p>
            {person.role} in {person.city}, {person.country}
          </p>
          <div className={styles.actions}>
            <a className={styles.primary} href={`${cardHref}${vcardName}`}>
              Save contact
            </a>
            <PrintButton />
          </div>
          <ul className={styles.links}>
            {contacts.map(({ id, label, printed, href }) => (
              <li key={id}>
                <a href={href}>
                  <svg viewBox="0 0 24 24" aria-hidden focusable="false">
                    <path d={icons[id]} />
                  </svg>
                  <span>{id === "phone" || id === "email" ? printed : label}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className={styles.note}>
            Prints eight double-sided cards on A4, {CARD.width} × {CARD.height} mm each. For a print shop, use the{" "}
            <a href={`${basePath}/brand/card/name-card-print.pdf`}>PDF with bleed</a>.
          </p>
        </div>
      </main>
      <PrintSheet qr={qr} />
    </>
  );
}
