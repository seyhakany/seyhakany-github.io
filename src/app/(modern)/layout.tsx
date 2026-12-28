import type { Viewport } from "next";
import { Anybody, Instrument_Sans, Kantumruy_Pro } from "next/font/google";
import type { ReactNode } from "react";
import { arrivalScript } from "@/components/switch/arrivalScript";
import { introScript } from "@/components/brand/introScript";
import { languageScript } from "@/components/language/languageScript";
import { themeScript } from "@/components/theme/themeScript";
import { rootMetadata } from "@/content/metadata";
import { newVersionHref } from "@/content/site";
import "@/styles/global.css";

const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body" });

// Browsers only fetch it when there are Khmer letters to show.
const khmer = Kantumruy_Pro({ subsets: ["khmer"], variable: "--font-khmer", preload: false });

export const metadata = rootMetadata;

export const viewport: Viewport = {
  themeColor: "#04061a",
  colorScheme: "dark light",
};

export default function ModernLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      className={`${display.variable} ${body.variable} ${khmer.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: languageScript(newVersionHref) }} />
        <script dangerouslySetInnerHTML={{ __html: arrivalScript }} />
        <script dangerouslySetInnerHTML={{ __html: introScript(newVersionHref) }} />
        <noscript>
          <style>{"[data-reveal]{opacity:1!important;transform:none!important;clip-path:none!important}"}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
