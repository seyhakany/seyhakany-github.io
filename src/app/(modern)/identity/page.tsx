import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import cards from "../../../../public/brand/images/mockup-cards.webp";
import laptop from "../../../../public/brand/images/mockup-laptop.webp";
import website from "../../../../public/brand/images/mockup-website.webp";
import { BrandMark, BrandWordmark } from "@/components/brand/BrandMark";
import { Construction } from "@/components/brand/guidelines/Construction";
import { LogoStage } from "@/components/brand/guidelines/LogoStage";
import styles from "@/components/brand/guidelines/guidelines.module.css";
import { person } from "@/content/portfolio";
import { basePath, site } from "@/content/site";

const description = "The SK logo, colors and type of Seyhakany Chheng, with files to download.";

export const metadata: Metadata = {
  title: "Brand guidelines",
  description,
  alternates: { canonical: `${site.url}/identity/` },
  openGraph: { url: `${site.url}/identity/`, title: `Brand guidelines | ${person.name}`, description },
};

const asset = (path: string) => `${basePath}/brand/${path}`;

const variations: { file: string; name: string; ground: keyof typeof grounds; wide?: boolean }[] = [
  { file: "sk-primary", name: "Primary", ground: "midnight" },
  { file: "sk-orbit", name: "With orbit", ground: "midnight" },
  { file: "sk-horizontal", name: "Horizontal", ground: "midnight", wide: true },
  { file: "sk-stacked-on-light", name: "Stacked, for light grounds", ground: "white", wide: true },
  { file: "sk-black", name: "Black", ground: "white" },
  { file: "sk-white", name: "White", ground: "purple" },
  { file: "sk-silver", name: "Silver", ground: "midnight" },
  { file: "sk-monochrome", name: "Monochrome, takes the text color", ground: "silver" },
  { file: "sk-horizontal-on-light", name: "Horizontal, for light grounds", ground: "white", wide: true },
];

const grounds = {
  midnight: styles.onMidnight,
  white: styles.onWhite,
  purple: styles.onPurple,
  silver: styles.onSilver,
};

const colors = [
  { name: "Midnight", hex: "#070A20", rgb: "7 10 32", use: "Ground", share: 6, light: true },
  { name: "Electric purple", hex: "#7038F5", rgb: "112 56 245", use: "Actions and accents", share: 3, light: true },
  { name: "Vibrant blue", hex: "#2F6BFF", rgb: "47 107 255", use: "Gradient middle", share: 2 },
  { name: "Cyan", hex: "#22D3EE", rgb: "34 211 238", use: "Gradient end and orbit node", share: 1.4 },
  { name: "Metallic silver", hex: "#C6CCDA", rgb: "198 204 218", use: "Orbit and quiet text", share: 1.8 },
  { name: "White", hex: "#FFFFFF", rgb: "255 255 255", use: "Text on midnight", share: 1.8 },
];

const downloads = [
  { name: "Primary mark", files: ["logo/sk-primary.svg", "png/sk-primary.png"] },
  { name: "Mark with orbit", files: ["logo/sk-orbit.svg", "png/sk-orbit.png"] },
  { name: "Horizontal logo", files: ["logo/sk-horizontal.svg", "png/sk-horizontal.png"] },
  { name: "Horizontal logo for light grounds", files: ["logo/sk-horizontal-on-light.svg", "png/sk-horizontal-on-light.png"] },
  { name: "Stacked logo", files: ["logo/sk-stacked.svg", "png/sk-stacked.png"] },
  { name: "White mark", files: ["logo/sk-white.svg", "png/sk-white.png"] },
  { name: "Black mark", files: ["logo/sk-black.svg", "png/sk-black.png"] },
  { name: "App icon", files: ["icons/app-icon.svg", "icons/icon-512.png"] },
  { name: "Social avatar", files: ["icons/social-avatar.svg", "icons/social-avatar.png"] },
  { name: "3D model", files: ["3d/sk-logo.glb"] },
];

export default function BrandPage() {
  return (
    <main lang="en" className={styles.page}>
      <section className={styles.opening}>
        <Link href="/new/" className={styles.home} aria-label={`${person.name}, home page`}>
          <BrandMark tone="mono" />
          <BrandWordmark />
        </Link>
        <LogoStage />
        <div className={styles.openingText}>
          <h1>The SK identity</h1>
          <p>Build. Create. Innovate.</p>
        </div>
      </section>

      <section className={`${styles.section} ${styles.onSilver} ${styles.idea}`}>
        <BrandMark tone="mono" title="SK" className={styles.giant} />
        <div>
          <h2>Two letters, one block</h2>
          <p>
            The K sits inside the S, held apart by a single channel. On its own, the K is close to the angle bracket
            that opens every HTML tag. The mark is one solid color here because it has to work before any color, metal or
            motion is added.
          </p>
        </div>
      </section>

      <section className={`${styles.section} ${styles.onMidnight} ${styles.split}`}>
        <div>
          <h2>Drawn on a grid</h2>
          <p>
            All 21 corners land on whole units. Strokes are 14 units thick, the channel is 8 units wide, and every
            diagonal runs at 45 degrees. Every file, the 3D model and the animation are generated from these points.
          </p>
        </div>
        <Construction />
      </section>

      <section aria-labelledby="variations" className={styles.onMidnight}>
        <div className={styles.section}>
          <h2 id="variations">One mark, many grounds</h2>
          <p>Use the gradient on midnight or white. On any other color, use solid white, black or silver.</p>
        </div>
        <ul className={styles.mosaic}>
          {variations.map(({ file, name, ground, wide }) => (
            <li key={file} className={`${grounds[ground]} ${wide ? styles.wide : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- SVG needs no optimisation */}
              <img src={asset(`logo/${file}.svg`)} alt="" loading="lazy" />
              <span>{name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${styles.section} ${styles.onWhite} ${styles.split}`}>
        <div>
          <h2>Room to breathe</h2>
          <p>Keep one stroke of clear space on every side: 14 units, or about a fifth of the mark’s height.</p>
          <p>
            The mark stays readable down to 12 pixels tall. Below 48 pixels, leave out the orbit. Don’t stretch it,
            outline it, tilt it or give it a glow.
          </p>
        </div>
        <div className={styles.space}>
          <div className={styles.clear}>
            <BrandMark tone="mono" />
          </div>
          <div className={styles.sizes} aria-label="The mark at 64, 40, 24 and 12 pixels tall" role="img">
            {[64, 40, 24, 12].map((size) => (
              <span key={size} style={{ height: size }}>
                <BrandMark tone="mono" />
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.onPurple}`}>
        <h2 className={styles.specimen}>Anybody</h2>
        <div className={styles.typeRow}>
          <p>
            Anybody sets the name and every heading. Headings use weight 800 at 128% width. The wordmark uses weight 700
            at 115% width with its letters converted to outlines.
          </p>
          <p>
            Instrument Sans sets everything you read, at weight 400, with 600 for buttons and labels. Both typefaces are
            free under the SIL Open Font License.
          </p>
        </div>
      </section>

      <section aria-labelledby="color" className={styles.onMidnight}>
        <h2 id="color" className="visually-hidden">
          Color
        </h2>
        <ul className={styles.palette}>
          {colors.map(({ name, hex, rgb, use, share, light }) => (
            <li key={hex} style={{ background: hex, color: light ? "#ffffff" : "#000000", flexGrow: share }}>
              <strong>{name}</strong>
              <span>{hex}</span>
              <span>RGB {rgb}</span>
              <span>{use}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="in-use" className={styles.onMidnight}>
        <div className={styles.section}>
          <h2 id="in-use">In use</h2>
        </div>
        <div className={styles.uses}>
          <Image src={cards} alt="Business cards: a midnight card with the name, and a silver stack with the mark" />
          <Image src={laptop} alt="An open laptop with the white SK mark on its lid" />
          <div className={styles.icons}>
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG needs no optimisation */}
            <img src={asset("icons/app-icon.svg")} alt="App icon" loading="lazy" />
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG needs no optimisation */}
            <img src={asset("icons/favicon.svg")} alt="Website icon" loading="lazy" />
          </div>
          <div className={styles.profile}>
            <div className={styles.cover}>
              <BrandMark tone="mono" />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG needs no optimisation */}
            <img src={asset("icons/social-avatar.svg")} alt="Social avatar" loading="lazy" />
            <strong>{person.name}</strong>
            <span>Frontend Developer</span>
          </div>
          <Image src={website} alt="The portfolio home page with the mark in its glass navigation" className={styles.full} />
        </div>
      </section>

      <section aria-labelledby="files" className={`${styles.section} ${styles.onSilver} ${styles.split}`}>
        <h2 id="files">Files</h2>
        <ul className={styles.files}>
          {downloads.map(({ name, files }) => (
            <li key={name}>
              <span>{name}</span>
              {files.map((file) => {
                const type = file.split(".").pop()?.toUpperCase();
                return (
                  <a key={file} href={asset(file)} download aria-label={`Download ${name} as ${type}`}>
                    {type}
                  </a>
                );
              })}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
