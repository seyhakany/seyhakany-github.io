"use client";
import styles from "./ui.module.css";
import { copyLabels, useCopy } from "./useCopy";

/** For visitors whose browser has no mail app to open. */
export function CopyEmail({ email }: { email: string }) {
  const { state, copy } = useCopy(email);
  return (
    <button type="button" className={`${styles.action} ${styles.copy}`} onClick={copy}>
      <span aria-live="polite">{copyLabels[state]}</span>
    </button>
  );
}
