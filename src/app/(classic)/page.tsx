import AboutPage from "@/classic/AboutPage";
import ContactPage from "@/classic/ContactPage";
import HomePage from "@/classic/HomePage";
import ProjectPage from "@/classic/ProjectPage";
import { homeMetadata, structuredData } from "@/content/metadata";

export const metadata = homeMetadata;

export default function Home() {
  return (
    <>
      <HomePage />
      <ProjectPage />
      <AboutPage />
      <ContactPage />
      <script
        type="application/ld+json"
        // Built only from constants in this repository; "<" is escaped so it cannot close the tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c"),
        }}
      />
    </>
  );
}
