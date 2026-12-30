"use client";
import styles from "./card.module.css";

export const PrintButton = () => (
  <button type="button" className={styles.secondary} onClick={() => window.print()}>
    Print cards
  </button>
);
