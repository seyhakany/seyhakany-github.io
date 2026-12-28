import { classicHref, newVersionHref } from "@/content/site";
import styles from "./VersionToggle.module.css";

const versions = [
  { id: "classic", label: "Classic", name: "Classic version", href: classicHref },
  { id: "new", label: "New", name: "New version", href: newVersionHref },
] as const;

/** The switch between the two versions, in the same place on both. */
export function VersionToggle({ current }: { current: "classic" | "new" }) {
  return (
    <nav className={styles.toggle} aria-label="Portfolio version">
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
