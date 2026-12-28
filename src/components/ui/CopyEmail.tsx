"use client";
import { useContent } from "@/components/language/languageStore";
import styles from "./ui.module.css";
import { useCopy } from "./useCopy";

/** For visitors whose browser has no mail app to open. */
export function CopyEmail({ email }: { email: string }) {
  const { text } = useContent();
  const labels = { idle: text.copyEmail, copied: text.emailCopied, failed: text.copyFailed };
  const { state, copy } = useCopy(email);
  return (
    <button type="button" className={`${styles.action} ${styles.copy}`} onClick={copy}>
      <span aria-live="polite">{labels[state]}</span>
    </button>
  );
}
