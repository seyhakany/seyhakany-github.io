import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/brand/BrandMark";
import styles from "./not-found.module.css";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className={styles.page}>
      <BrandMark className={styles.mark} />
      <h1>Page not found</h1>
      <p>This address doesn’t match anything on the site.</p>
      <Link href="/">Go to the home page</Link>
    </main>
  );
}
