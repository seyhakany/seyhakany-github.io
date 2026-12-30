// Makes the print shop PDFs and the link preview from the built card page, so run `yarn build` first.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const file = (path) => fileURLToPath(new URL(path, import.meta.url));
const output = file("../../public/brand/card");
const port = "3211";

const server = spawn(process.execPath, [file("../serve-out.mjs")], {
  cwd: file("../.."),
  env: { ...process.env, PORT: port, PAGES_BASE_PATH: "" },
  stdio: ["ignore", "pipe", "inherit"],
});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  await once(server.stdout, "data");
  await mkdir(output, { recursive: true });
  const open = async (options) => {
    const page = await browser.newPage({ reducedMotion: "reduce", ...options });
    const response = await page.goto(`http://localhost:${port}/card/`, { waitUntil: "networkidle" });
    if (!response.ok()) throw new Error("The card page is not in out/. Run yarn build first.");
    await page.evaluate(() => document.fonts.ready);
    return page;
  };

  // One card, front then back, each page 3 mm larger than the card on every side.
  const printCard = async (name, back) => {
    const page = await open();
    await page.evaluate((sides) => {
      document.querySelector("main").remove();
      const sheets = document.querySelectorAll("[data-print-sheets] > div");
      sheets.forEach((sheet, index) => {
        sheet.outerHTML = `<div class="one"><svg><use href="#${sides[index]}" width="100%" height="100%"/></svg></div>`;
      });
    }, ["card-front", back]);
    await page.addStyleTag({
      content: `@page { size: 91.6mm 60mm; margin: 0 }
        [data-print-sheets] { page: auto !important }
        .one { width: 100vw; height: 100vh; overflow: hidden; break-after: page }
        .one:last-of-type { break-after: auto }
        .one svg { display: block; width: 91.6mm; height: 60mm }
        .one svg, symbol { overflow: visible }`,
    });
    await page.pdf({ path: `${output}/${name}.pdf`, width: "91.6mm", height: "60mm", printBackground: true });
  };
  await printCard("name-card-print", "card-back");
  await printCard("name-card-nfc", "card-back-nfc");

  const preview = await open({ viewport: { width: 1200, height: 630 } });
  await preview.evaluate(() => {
    const art = document.querySelector("[data-side] svg");
    document.body.replaceChildren(art);
  });
  await preview.addStyleTag({
    content: `body { display: grid; place-items: center; height: 630px; background: #7038f5 }
      body > svg { width: 860px !important; border-radius: 8px; box-shadow: 0 30px 70px rgb(28 6 92 / .55) }`,
  });
  await preview.screenshot({ path: `${output}/preview.png` });
} finally {
  await browser.close();
  server.kill();
}
