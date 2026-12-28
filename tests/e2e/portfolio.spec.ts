import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const sceneState = (page: Page) => page.evaluate(() => document.documentElement.dataset.scene);

/** Collects anything the page reports as broken. */
function watchProblems(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });
  return problems;
}

async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = await page.evaluate(() => window.innerHeight * 0.8);
  for (let y = 0; y <= height; y += step) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(60);
  }
}

test("loads and survives a full scroll in both directions without errors", async ({ page }) => {
  const problems = watchProblems(page);
  await page.goto("./new/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Seyhakany Chheng");
  await expect.poll(() => sceneState(page), { timeout: 30_000 }).toBe("ready");
  await scrollThrough(page);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(800);
  expect(await sceneState(page)).toBe("ready");
  expect(problems).toEqual([]);
});

test("shows the complete page when WebGL is unavailable", async ({ page }) => {
  const problems = watchProblems(page);
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("./new/");
  await expect.poll(() => sceneState(page)).toBe("unavailable");
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("heading", { name: "KhmerCare" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("img", { name: "KhmerCare home page" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("falls back when the graphics context is lost", async ({ page }) => {
  await page.goto("./new/");
  await expect.poll(() => sceneState(page), { timeout: 30_000 }).toBe("ready");
  await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    canvas?.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
  });
  await expect.poll(() => sceneState(page)).toBe("unavailable");
});

test("draws only when needed for people who prefer reduced motion", async ({ page }) => {
  await page.addInitScript(() => {
    const draw = WebGL2RenderingContext.prototype.drawArraysInstanced;
    Object.assign(window, { draws: 0 });
    WebGL2RenderingContext.prototype.drawArraysInstanced = function (...args) {
      (window as unknown as { draws: number }).draws += 1;
      return draw.apply(this, args);
    };
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./new/");
  await expect.poll(() => sceneState(page), { timeout: 30_000 }).toBe("ready");
  const draws = () => page.evaluate(() => (window as unknown as { draws: number }).draws);
  await page.waitForTimeout(1500);
  const before = await draws();
  expect(before).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  expect(await draws()).toBe(before);
  await page.evaluate(() => document.getElementById("about")?.scrollIntoView());
  await expect.poll(draws).toBeGreaterThan(before);
});

test("navigation, theme and details work from the keyboard", async ({ page }) => {
  await page.goto("./new/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.getByRole("button", { name: "Switch to light theme" }).press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("link", { name: "About", exact: true }).press("Enter");
  await expect(page.getByRole("link", { name: "About", exact: true })).toHaveAttribute("aria-current", "true", { timeout: 10_000 });
  const more = page.getByRole("button", { name: "Read more" }).first();
  await more.press("Enter");
  await expect(page.getByText("we're here to help you become your best self")).toBeVisible();
});

test("the project menu jumps to a project and marks it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./new/");
  const menu = page.getByRole("navigation", { name: "Projects" });
  await expect(menu.getByRole("link")).toHaveCount(7);
  await menu.getByRole("link", { name: "KhmerCare" }).press("Enter");
  await expect(page.getByRole("heading", { name: "KhmerCare" })).toBeInViewport();
  await expect(menu.locator("[aria-current]")).toHaveText("KhmerCare");
  await expect(menu.getByRole("link", { name: "KhmerCare" })).toBeInViewport();
  // The menu makes room for the next section.
  await page.evaluate(() => document.getElementById("about")?.scrollIntoView());
  await expect(menu.getByRole("link", { name: "KhmerCare" })).not.toBeInViewport();
});

test("links open safely and lead somewhere", async ({ page, request }) => {
  await page.goto("./new/");
  const external = page.locator('a[target="_blank"]');
  expect(await external.count()).toBeGreaterThan(5);
  for (const link of await external.all()) {
    expect(await link.getAttribute("rel")).toContain("noopener");
    expect(await link.getAttribute("href")).toMatch(/^(https:\/\/|\/)/);
  }
  const resume = await page.getByRole("link", { name: /View résumé/ }).getAttribute("href");
  expect((await request.get(new URL(resume!, page.url()).href)).status()).toBe(200);
});

test("fits the screen without sideways scrolling", async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("./new/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

for (const theme of ["dark", "light"]) {
  test(`has no detectable accessibility problems in the ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./new/");
    if (theme === "light") await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect.poll(() => sceneState(page), { timeout: 30_000 }).toBe("ready");
    await page.addStyleTag({ content: "[data-reveal]{opacity:1!important;transform:none!important}" });
    await page.waitForTimeout(400);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
  });
}
