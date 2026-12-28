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

test("the email address can be copied in both versions", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["./new/", "./"]) {
    await page.goto(path);
    await page.evaluate(() => navigator.clipboard.writeText(""));
    await page.getByRole("button", { name: "Copy email" }).click();
    await expect(page.getByRole("button", { name: "Email copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^\S+@\S+$/);
  }
});

test("the chosen theme carries over to the other version", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./new/");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.getByRole("link", { name: "Classic version" }).click();
  await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.getByRole("link", { name: "New version" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

test("a project picture opens large and closes again", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./new/");
  await page.getByRole("button", { name: "Larger picture of KhmerCare" }).click();
  const dialog = page.getByRole("dialog", { name: "KhmerCare" });
  await expect(dialog.getByRole("img", { name: "KhmerCare home page" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include("dialog").analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Larger picture of KhmerCare" })).toBeFocused();
});

test("a 3D project screen turns when dragged and opens when tapped", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./new/");
  await expect.poll(() => sceneState(page), { timeout: 30_000 }).toBe("ready");
  await page.evaluate(() => document.getElementById("projects")?.scrollIntoView());
  await page.waitForTimeout(1500);
  const { width, height } = page.viewportSize()!;
  const [x, y] = width >= 900 ? [width * 0.72, height * 0.5] : [width * 0.5, height * 0.3];
  const dialog = page.getByRole("dialog", { name: "Pathmazing Academy" });
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 80, y, { steps: 4 });
  await expect(page.locator("html")).toHaveCSS("cursor", "grabbing");
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(dialog).toBeHidden();
  await page.mouse.click(x, y);
  await expect(dialog).toBeVisible();
});

/** Opens the page without movement, with one part of the scene in view. */
async function openAt(page: Page, stage: number) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./new/");
  await expect.poll(() => sceneState(page), { timeout: 30_000 }).toBe("ready");
  await page.evaluate((index) => {
    document.querySelector(`[data-stage="${index}"]`)?.scrollIntoView({ block: "center", behavior: "instant" });
  }, stage);
  await page.waitForTimeout(1500);
  const { width, height } = page.viewportSize()!;
  return { wide: width >= 900, width, height };
}

test("the phone beside a project shows its mobile site", async ({ page }) => {
  const { wide, width, height } = await openAt(page, 6);
  await page.mouse.click(...(wide ? ([width * 0.08, height * 0.65] as const) : ([48, height * 0.38] as const)));
  const dialog = page.getByRole("dialog", { name: "KhmerCare" });
  await expect(dialog.getByRole("img", { name: "KhmerCare home page on a phone" })).toBeVisible();
});

test("a career step names its role when tapped", async ({ page }) => {
  const { wide, width, height } = await openAt(page, 8);
  const role = page.locator("[data-role-label]");
  await expect(role).toHaveText("Lead web developer");
  await page.mouse.click(...(wide ? ([width * 0.55, height * 0.68] as const) : ([width * 0.22, height * 0.38] as const)));
  await expect(role).toHaveText("Intern");
});

test("a framework logo can be turned by hand", async ({ page }) => {
  const { wide, width, height } = await openAt(page, 9);
  const [x, y] = wide ? [width * 0.27, height * 0.5] : [width * 0.5, height * 0.3];
  await page.mouse.move(x, y);
  const shot = () => page.screenshot({ clip: { x: x - 100, y: y - 100, width: 200, height: 200 } });
  const before = await shot();
  await page.mouse.down();
  await page.mouse.move(x + 90, y, { steps: 4 });
  await expect(page.locator("html")).toHaveCSS("cursor", "grabbing");
  expect((await shot()).equals(before)).toBe(false);
  await page.mouse.up();
  await expect(page.locator("html")).not.toHaveCSS("cursor", "grabbing");
});

test("the menu highlight can be dragged to another section", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./new/");
  const menu = page.getByRole("navigation", { name: "Main" });
  await menu.getByRole("link", { name: "Projects" }).click();
  await expect(menu.getByRole("link", { name: "Projects" })).toHaveAttribute("aria-current", "true");
  const from = (await menu.getByRole("link", { name: "Projects" }).boundingBox())!;
  const to = (await menu.getByRole("link", { name: "Contact" }).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + 20, { steps: 6 });
  await page.mouse.up();
  await expect(menu.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "true");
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
