"use client";
import { useEffect, useRef } from "react";
import { useContent } from "@/components/language/languageStore";
import { shapeTick } from "@/components/writing/shapeTick";
import { currentWord, setWord } from "@/components/writing/wordStore";
import styles from "./ui.module.css";
import { useCopy } from "./useCopy";

/** How long the tiles hold the tick, including the time they take to form it, in milliseconds. */
const TICK_MS = 2600;

/** For visitors whose browser has no mail app to open. The tiles of the logo answer with a tick. */
export function CopyEmail({ email }: { email: string }) {
  const { text } = useContent();
  const labels = { idle: text.copyEmail, copied: text.emailCopied, failed: text.copyFailed };
  const { state, copy } = useCopy(email);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const press = async () => {
    // A name the visitor has written stays where it is.
    if (!(await copy()) || currentWord()) return;
    const tick = shapeTick();
    setWord(tick);
    timer.current = window.setTimeout(() => {
      if (currentWord() === tick) setWord(null);
    }, TICK_MS);
  };
  return (
    <button type="button" className={`${styles.action} ${styles.copy}`} onClick={press}>
      <span aria-live="polite">{labels[state]}</span>
    </button>
  );
}
