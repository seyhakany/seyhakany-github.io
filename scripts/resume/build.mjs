// Prints resume.html to public/resume.pdf. It needs the network for its two web fonts.
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const file = (path) => fileURLToPath(new URL(path, import.meta.url));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const page = await browser.newPage();
  await page.goto(`file://${file("./resume.html")}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: file("../../public/resume.pdf"), format: "A4", printBackground: true, tagged: true });
} finally {
  await browser.close();
}
