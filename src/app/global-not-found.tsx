import type { Metadata } from "next";
import { Anybody, Instrument_Sans } from "next/font/google";
import { BrandMark } from "@/components/brand/BrandMark";
import { rootMetadata } from "@/content/metadata";
import { newVersionHref } from "@/content/site";
import "@/styles/global.css";
import styles from "./global-not-found.module.css";

const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = { ...rootMetadata, title: "Page not found" };

export default function GlobalNotFound() {
  return (
    <html lang="en" data-theme="dark" className={`${display.variable} ${body.variable}`}>
      <body>
        <main className={styles.page}>
          <BrandMark className={styles.mark} />
          <h1>Page not found</h1>
          <p>This address doesn’t match anything on the site.</p>
          <a href={newVersionHref}>Go to the home page</a>
        </main>
      </body>
    </html>
  );
}
