import type { Metadata } from "next";
import { education, person, skills } from "./portfolio";
import { basePath, site } from "./site";

/** Shared by the classic and the new version, which have separate root layouts. */
export const rootMetadata: Metadata = {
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

const socialImage = {
  url: `${basePath}/brand/images/social.png`,
  width: 1200,
  height: 630,
  alt: "The SK logo in polished purple, blue and cyan metal beside the name Seyhakany Chheng, senior frontend developer",
};

/** Both versions show the same portfolio, so search engines are pointed at the home page. */
export const homeMetadata: Metadata = {
  alternates: { canonical: `${site.url}/` },
  openGraph: {
    type: "profile",
    url: `${site.url}/`,
    siteName: person.name,
    title: site.title,
    description: site.description,
    images: [socialImage],
  },
  twitter: {
    card: "summary_large_image",
    title: site.title,
    description: site.description,
    images: [socialImage],
  },
};

export const structuredData = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: `${site.url}/`,
  mainEntity: {
    "@type": "Person",
    name: person.name,
    jobTitle: person.role,
    url: `${site.url}/`,
    alumniOf: { "@type": "CollegeOrUniversity", name: education.school },
    knowsAbout: skills.map((skill) => skill.name),
    sameAs: Object.values(person.links),
  },
};
