import { Providers } from "@/components/Providers";
import { BrandIntro } from "@/components/brand/BrandIntro";
import { TitleBar } from "@/components/layout/TitleBar";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Hero } from "@/components/sections/Hero";
import { Projects } from "@/components/sections/Projects";
import { homeMetadata } from "@/content/metadata";
import { Experience } from "@/experience/Experience";
import "@/styles/turn-page.css";

export const metadata = homeMetadata;

export default function NewVersion() {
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
    </Providers>
  );
}
