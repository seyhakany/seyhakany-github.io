import type { StaticImageData } from "next/image";
import academy from "../../public/images/projects/PathmazingAcademy.png";
import vipSports from "../../public/images/projects/VIPSPORT.png";
import stars from "../../public/images/projects/stars.png";
import academyScreen from "../../public/images/projects/academy-screen.webp";
import starsScreen from "../../public/images/projects/stars-screen.webp";
import khmerCareScreen from "../../public/images/projects/khmercare-screen.webp";
import academyPage from "../../public/images/projects/academy-page.webp";
import academyPhonePage from "../../public/images/projects/academy-phone-page.webp";
import starsPage from "../../public/images/projects/stars-page.webp";
import starsPhonePage from "../../public/images/projects/stars-phone-page.webp";
import khmerCarePage from "../../public/images/projects/khmercare-page.webp";
import khmerCarePhonePage from "../../public/images/projects/khmercare-phone-page.webp";
import seaGames from "../../public/images/projects/SEAGAME.png";
import bquest from "../../public/images/projects/bquest.svg";
import khmerCare from "../../public/images/projects/khmer-care.svg";
import reactLogo from "../../public/images/tech/react.png";
import vueLogo from "../../public/images/tech/vue.png";
import angularLogo from "../../public/images/tech/angular.png";

export const person = {
  name: "Seyhakany Chheng",
  role: "Senior frontend developer",
  summary:
    "Meticulous web developer with over 7 years of front-end experience and a passion for responsive website design.",
  /** Shown under the name, for visitors who only read the first screen. */
  facts: ["7+ years", "React and Next.js", "Phnom Penh"],
  email: "seyhakany8@gmail.com",
  phone: "+855 10 715 526",
  city: "Phnom Penh",
  country: "Cambodia",
  links: {
    linkedIn: "https://www.linkedin.com/in/chheng-seyhakany-1975a814a",
    facebook: "https://www.facebook.com/seyha.kany.1",
    github: "https://github.com/seyhakany",
  },
} as const;

export type Project = {
  id: string;
  name: string;
  year: string;
  /** The logo. */
  image: StaticImageData;
  /** The live site at 1280 by 800, shown instead of the logo. */
  screenshot?: StaticImageData;
  /** The live home page from top to bottom, on a computer and on a phone. */
  page?: StaticImageData;
  phonePage?: StaticImageData;
  /** Colours taken from the project's own logo, used on its 3D screen. */
  colors: [string, string];
  summary: string;
  details?: string;
  /** Shown on the project's page once known. */
  role?: string;
  tools?: string[];
  result?: string;
  live?: string;
};

export const projects: Project[] = [
  {
    id: "pathmazing-academy",
    name: "Pathmazing Academy",
    year: "2024",
    image: academy,
    screenshot: academyScreen,
    page: academyPage,
    phonePage: academyPhonePage,
    colors: ["#0a5fa8", "#f2b91d"],
    summary:
      "Join our transformative training program to enhance your skills for the future, expand your professional network, and increase your value in the job market.",
    details:
      "We offer more than just professional training; we're here to help you become your best self.",
    live: "https://pathmazingacademy.com/km",
  },
  {
    id: "vip-sports",
    name: "VIPSPORT",
    year: "2024",
    image: vipSports,
    colors: ["#1f3a63", "#c9a04a"],
    summary:
      "A VIP gateway offering exclusive and privileged access for sports fans and enthusiasts to join NOCC sports events, non-sport events, and other collaborative events.",
    live: "https://vipsports.com.kh/",
  },
  {
    id: "stars-landing",
    name: "STARS (Landing)",
    year: "2024",
    image: stars,
    screenshot: starsScreen,
    page: starsPage,
    phonePage: starsPhonePage,
    colors: ["#0b3fc4", "#f5b81f"],
    summary:
      "STARS by Pathmazing is an employee engagement app that specializes in gamification and HR solutions, with the aim of elevating employee experience across enterprises.",
    live: "https://starsreward.com/en",
  },
  {
    id: "gms-tms",
    name: "GMS and TMS",
    year: "2023",
    image: seaGames,
    colors: ["#0b7cc1", "#d99a1c"],
    summary:
      "GMS (Game Management System) manages entry by name and entry by number for the 11 countries that took part in the 32nd SEA Games. TMS (Ticketing Management System) manages tickets for all of its sports.",
    details:
      "GMS also covers catering, transportation, card control, accreditation registration, arrivals and departures, and more.",
  },
  {
    id: "bquest",
    name: "BQuest",
    year: "2022",
    image: bquest,
    colors: ["#004a98", "#5bb4e8"],
    summary:
      "BQuest is a do-it-yourself estate planning tool: a digital way to ensure the things you value will legally make it into the right hands after you're gone.",
    details:
      "You can catalog your possessions into a secure digital vault, which automatically updates your estate summary, your letter of wishes, your will, or your declaration of trust. Update it at any time. BQuest has since become COVET.",
    live: "https://bquest.io/",
  },
  {
    id: "khmercare",
    name: "KhmerCare",
    year: "2022",
    image: khmerCare,
    screenshot: khmerCareScreen,
    page: khmerCarePage,
    phonePage: khmerCarePhonePage,
    colors: ["#36a52c", "#f59b1b"],
    summary:
      "Cambodia's first crowdfunding platform. Help support local causes and the people you love from near and far.",
    details:
      "KhmerCare is a trusted and fully transparent system created to simplify making an immediate impact on people's lives.",
    live: "https://khmercare.com/",
  },
  {
    id: "stars-portal",
    name: "Stars (Portal)",
    year: "2019",
    image: stars,
    colors: ["#0b3fc4", "#f5b81f"],
    summary:
      "An HR tool that increases employee engagement through timely recognition. Its reward program recognizes and motivates staff by awarding “Stars”, much like a loyalty program.",
    details:
      "Stars are typically awarded by managers, but other staff members may award them as well, which mimics a 360-degree feedback mechanism. Staff members may use their Stars to bid in an auction or redeem rewards from an integrated catalog of prizes.",
  },
];

export type Job = { company: string; period: string; roles: readonly string[] };

/** Oldest first. Each role is a step in the scene, so a new role needs a step in `careerSteps.ts`. */
export const experience: readonly Job[] = [
  {
    company: "Pathmazing Inc",
    period: "Sep 2019 to Mar 2025",
    roles: ["Intern", "Junior web developer", "Senior web developer", "Lead web developer"],
  },
  { company: "Wing Bank", period: "Apr 2025 to present", roles: ["Senior frontend developer"] },
];

export const education = {
  degree: "Bachelor of Computer Science",
  school: "Royal University of Phnom Penh",
  period: "2014 to 2018",
} as const;

export type Skill = {
  id: "react" | "vue" | "angular";
  name: string;
  /** What it mostly stands for in this work. */
  focus: string;
  /** Libraries and frameworks used with it. */
  tools: string[];
  /** What it was used for. */
  description: string;
  image: StaticImageData;
};

export const skills: Skill[] = [
  {
    id: "react",
    name: "React",
    focus: "Main framework",
    tools: ["Next.js", "Redux Toolkit", "Material UI", "TypeScript"],
    description: "My first choice, used across many projects.",
    image: reactLogo,
  },
  {
    id: "vue",
    name: "Vue",
    focus: "Client work",
    tools: ["Nuxt", "Vuex"],
    description: "Used on a project for a US client.",
    image: vueLogo,
  },
  {
    id: "angular",
    name: "Angular",
    focus: "Maintenance",
    tools: ["NgRx", "Bootstrap"],
    description: "Used to maintain an existing web application.",
    image: angularLogo,
  },
];
