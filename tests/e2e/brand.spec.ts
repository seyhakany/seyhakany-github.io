import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const intro = (page: Page) => page.evaluate(() => document.documentElement.dataset.intro);

test("the intro ends on its own, frees its canvas and plays once per session", async ({ page }) => {
  await page.goto("./new/");
  await expect.poll(() => intro(page), { timeout: 20_000 }).toBe("done");
  await expect(page.locator("[data-brand-intro]")).toBeHidden();
  await expect(page.locator("[data-brand-intro] canvas")).toHaveCount(0);
  await expect(page.locator("[data-brand-home]")).toBeVisible();
  await page.reload();
  expect(await intro(page)).toBeUndefined();
});

test("any key ends the intro", async ({ page }) => {
  await page.goto("./new/");
  await expect(page.getByRole("button", { name: "Skip intro" })).toBeAttached();
  await page.keyboard.press("Escape");
  await expect.poll(() => intro(page), { timeout: 3_000 }).toBe("done");
});

test("the intro does not play with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./new/");
  expect(await intro(page)).toBeUndefined();
  await expect(page.locator("[data-brand-intro]")).toBeHidden();
});

test("the guidelines page works, fits and is accessible", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("response", (response) => response.status() >= 400 && problems.push(response.url()));

  await page.goto("./identity/");
  await expect(page.locator("canvas")).toHaveCount(1);
  for (const finish of ["Chrome", "Glass"]) {
    await page.getByRole("button", { name: finish }).click();
    await expect(page.getByRole("button", { name: finish })).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "Orbit" }).click();
  await page.getByRole("button", { name: "Replay" }).click();

  for (const link of await page.locator("a[download]").all()) {
    const href = new URL((await link.getAttribute("href"))!, page.url()).href;
    expect((await page.request.get(href)).status(), href).toBe(200);
  }
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);

  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  expect(problems).toEqual([]);
});

test("the guidelines page shows the flat mark without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("./identity/");
  await expect(page.getByRole("img", { name: "The SK logo in 3D" }).locator("svg")).toBeVisible();
  await expect(page.getByRole("button", { name: "Chrome" })).toHaveCount(0);
});

test("every page has the favicon, Apple icon and manifest, and they load", async ({ page }) => {
  for (const path of ["./", "./new/", "./identity/", "./card/", "./404.html"]) {
    await page.goto(path);
    for (const selector of [
      'link[rel="icon"][href*="favicon.ico"]',
      'link[rel="icon"][href*="favicon.svg"]',
      'link[rel="apple-touch-icon"]',
      'link[rel="manifest"]',
    ]) {
      const link = page.locator(selector);
      await expect(link, `${selector} on ${path}`).toHaveCount(1);
      const href = new URL((await link.getAttribute("href"))!, page.url()).href;
      expect((await page.request.get(href)).status(), href).toBe(200);
    }
  }
});

test("the social image loads", async ({ page }) => {
  await page.goto("./");
  const image = new URL((await page.locator('meta[property="og:image"]').getAttribute("content"))!);
  expect(image.origin).toBe("https://seyhakany.github.io");
  expect((await page.request.get(new URL(image.pathname, page.url()).href)).status()).toBe(200);
});
