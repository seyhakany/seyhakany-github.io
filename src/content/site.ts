export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const site = {
  url: "https://seyhakany.github.io/seyhakany-github.io",
  title: "Seyhakany Chheng, senior frontend developer",
  description:
    "Portfolio of Seyhakany Chheng, a senior frontend developer with over 7 years of front-end experience in React, Next.js, Vue and Angular.",
} as const;

/** The new version is the home page. The classic design lives beside it. */
export const newVersionHref = `${basePath}/`;
export const classicHref = `${basePath}/classic/`;

/** The digital name card, which its printed copies link to with a QR code. */
export const cardHref = `${basePath}/card/`;

export const resumeHref = `${basePath}/resume.pdf`;

/** Page sections in scroll order that appear in the navigation. */
export const navigation = [
  { id: "home", label: "Home", color: "var(--purple)" },
  { id: "projects", label: "Projects", color: "var(--blue)" },
  { id: "about", label: "About", color: "var(--cyan)" },
  { id: "contact", label: "Contact", color: "var(--silver)" },
] as const;

export type NavigationId = (typeof navigation)[number]["id"];
