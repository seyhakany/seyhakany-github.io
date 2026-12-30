import type { Metadata } from "next";
import { newVersionHref, site } from "@/content/site";

export const metadata: Metadata = {
  title: "Moved",
  alternates: { canonical: `${site.url}/` },
  robots: { index: false },
};

/** Keeps the rest of the address, so links to a project or a section still open it. */
const forward = `location.replace(${JSON.stringify(newVersionHref)}+location.search+location.hash)`;

/** The new version lived here before it became the home page, so shared links still lead here. */
export default function Moved() {
  return (
    <main style={{ padding: "2rem" }}>
      <script dangerouslySetInnerHTML={{ __html: forward }} />
      <noscript>
        <meta httpEquiv="refresh" content={`0;url=${newVersionHref}`} />
      </noscript>
      <h1>This page has moved</h1>
      <a href={newVersionHref}>Go to the home page</a>
    </main>
  );
}
