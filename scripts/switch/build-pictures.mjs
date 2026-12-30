// Takes the pictures of both versions that fly through the 3D switch. Run `yarn build` first.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const port = 3260;
const folder = "public/switch";
const sizes = {
  phone: { width: 390, height: 844, scale: 1.5 },
  tablet: { width: 820, height: 1180, scale: 1 },
  desktop: { width: 1440, height: 900, scale: 1 },
};

const server = spawn("node", ["scripts/serve-out.mjs"], { env: { ...process.env, PORT: String(port), PAGES_BASE_PATH: "" } });
await once(server.stdout, "data");
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function take({ version, theme, language, size }) {
  const { width, height, scale } = sizes[size];
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: scale,
    // Shows everything in its place at once.
    reducedMotion: "reduce",
  });
  await page.addInitScript(
    ([look, words]) => {
      localStorage.setItem("sk-theme", look);
      localStorage.setItem("sk-language", words);
      sessionStorage.setItem("sk-intro", "1");
    },
    [theme, language],
  );
  // A day without snow or petals.
  await page.clock.setSystemTime(new Date("2027-06-10T09:00:00+07:00"));
  await page.goto(`http://localhost:${port}${version === "new" ? "/" : "/classic/"}`);
  if (version === "new") await page.waitForFunction(() => document.documentElement.dataset.scene === "ready");
  await page.waitForTimeout(version === "new" ? 2500 : 4000);
  const name = `${version}-${theme}${language === "km" ? "-km" : ""}-${size}.webp`;
  await sharp(await page.screenshot()).webp({ quality: 78 }).toFile(`${folder}/${name}`);
  await page.close();
  console.log(name);
}

const jobs = [];
for (const size of Object.keys(sizes))
  for (const theme of ["dark", "light"]) {
    jobs.push({ version: "classic", theme, language: "en", size });
    for (const language of ["en", "km"]) jobs.push({ version: "new", theme, language, size });
  }
try {
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) await take(job);
    }),
  );
} finally {
  await browser.close();
  server.kill();
}
