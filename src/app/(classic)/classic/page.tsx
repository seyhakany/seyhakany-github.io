import AboutPage from "@/classic/AboutPage";
import ContactPage from "@/classic/ContactPage";
import HomePage from "@/classic/HomePage";
import ProjectPage from "@/classic/ProjectPage";
import { homeMetadata } from "@/content/metadata";

export const metadata = homeMetadata;

export default function Home() {
  return (
    <>
      <HomePage />
      <ProjectPage />
      <AboutPage />
      <ContactPage />
    </>
  );
}
