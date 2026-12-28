import type { Metadata, Viewport } from "next";
import { Anybody, Instrument_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { introScript } from "@/components/brand/introScript";
import { person } from "@/content/portfolio";
import { basePath, site } from "@/content/site";
import "@/styles/global.css";

const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  // Next.js adds the base path to the social image itself.
  metadataBase: new URL(new URL(site.url).origin),
  title: { default: site.title, template: `%s | ${person.name}` },
  description: site.description,
  authors: [{ name: person.name, url: site.url }],
  // Listed here because the favicon.ico file convention leaves the home page without a link to it.
  icons: {
    icon: [
      { url: `${basePath}/brand/icons/favicon.ico`, sizes: "48x48", type: "image/x-icon" },
      { url: `${basePath}/brand/icons/favicon.svg`, sizes: "any", type: "image/svg+xml" },
    ],
    apple: { url: `${basePath}/brand/icons/apple-touch-icon.png`, sizes: "180x180", type: "image/png" },
  },
  referrer: "strict-origin-when-cross-origin",
};

export const viewport: Viewport = {
  themeColor: "#04061a",
  colorScheme: "dark light",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      className={`${display.variable} ${body.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: introScript(`${basePath}/`) }} />
        <noscript>
          <style>{"[data-reveal]{opacity:1!important;transform:none!important;clip-path:none!important}"}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
