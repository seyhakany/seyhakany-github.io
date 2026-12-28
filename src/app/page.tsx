import type { Metadata } from "next";
import { Providers } from "@/components/Providers";
import { BrandIntro } from "@/components/brand/BrandIntro";
import { TitleBar } from "@/components/layout/TitleBar";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Hero } from "@/components/sections/Hero";
import { Projects } from "@/components/sections/Projects";
import { education, person, skills } from "@/content/portfolio";
import { site } from "@/content/site";
import { Experience } from "@/experience/Experience";

export const metadata: Metadata = {
  alternates: { canonical: `${site.url}/` },
  openGraph: {
    type: "profile",
    url: `${site.url}/`,
    siteName: person.name,
    title: site.title,
    description: site.description,
  },
  twitter: {
    card: "summary_large_image",
    title: site.title,
    description: site.description,
  },
};

const structuredData = {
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

export default function Home() {
  return (
    <Providers>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <TitleBar />
      <Experience />
      <main id="main">
        <Hero />
        <Projects />
        <About />
        <Contact />
      </main>
      <BrandIntro />
      <script
        type="application/ld+json"
        // Built only from constants in this repository; "<" is escaped so it cannot close the tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c"),
        }}
      />
    </Providers>
  );
}
