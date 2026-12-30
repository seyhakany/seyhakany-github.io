import { expect, test, type Page } from "@playwright/test";

/** The new version, which is the home page, with or without the sub-path of GitHub Pages. */
const HOME = /^http:\/\/[^/]+\/(seyhakany-github\.io\/)?$/;

/** Collects anything the page reports as broken. */
function watchProblems(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("response", (response) => response.status() >= 400 && problems.push(response.url()));
  return problems;
}

/** Records each step of the 3D switch, on both pages: the canvas, then the state of the arriving page. */
async function watchSwitch(page: Page) {
  const steps: string[] = [];
  await page.exposeFunction("recordStep", (step: string) => steps.push(step));
  await page.addInitScript(() => {
    const { recordStep } = window as unknown as { recordStep: (step: string) => void };
    let last = "";
    const record = (step: string) => {
      if (step !== last) recordStep(step);
      last = step;
    };
    new MutationObserver(() => {
      const state = document.documentElement?.dataset.switch;
      const canvas = document.querySelector(".version-switch-canvas");
      if (state) record(state);
      else if (canvas) record("closing");
      else if (last) record("done");
    }).observe(document, { subtree: true, childList: true, attributeFilter: ["data-switch"] });
  });
  return steps;
}

const switchOf = (page: Page) => page.getByRole("navigation", { name: "Portfolio version" });
const wholeSwitch = ["closing", "arriving", "opening", "done"];

test("switches from the classic version to the new one and back in 3D", async ({ page }) => {
  test.slow();
  const problems = watchProblems(page);
  const steps = await watchSwitch(page);
  await page.goto("./classic/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("CHHENG SEYHAKANY");
  await expect(switchOf(page).locator("[aria-current=page]")).toHaveText("Classic");
  await page.getByRole("link", { name: "New version" }).click();
  await expect(page).toHaveURL(HOME, { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Seyhakany Chheng");
  await expect.poll(() => steps, { timeout: 30_000 }).toEqual(wholeSwitch);
  await expect(page.locator(".version-switch-canvas")).toHaveCount(0);
  await expect(switchOf(page).locator("[aria-current=page]")).toHaveText("New");
  await page.getByRole("link", { name: "Classic version" }).click();
  await expect(page.getByRole("link", { name: "New version" })).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => steps, { timeout: 30_000 }).toEqual([...wholeSwitch, ...wholeSwitch]);
  expect(problems).toEqual([]);
});

test("switches without the animation for people who prefer reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const steps = await watchSwitch(page);
  await page.goto("./classic/");
  await page.getByRole("link", { name: "New version" }).click();
  await expect(page).toHaveURL(HOME);
  await expect(page.getByRole("link", { name: "Classic version" })).toBeVisible();
  expect(steps).toEqual([]);
});

test("keeps the switch in the same place on both versions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./classic/");
  const classic = await switchOf(page).boundingBox();
  await page.goto("./");
  const modern = await switchOf(page).boundingBox();
  expect(Math.abs(modern!.x - classic!.x)).toBeLessThan(1);
  expect(Math.abs(modern!.y - classic!.y)).toBeLessThan(1);
});

test("the switch shrinks on phones while scrolling down and returns on the way up", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const phone = page.viewportSize()!.width < 900;
  for (const path of ["./", "./classic/"]) {
    await page.goto(path);
    const width = async () => Math.round((await switchOf(page).boundingBox())!.width);
    const full = await width();
    await page.evaluate(() => window.scrollTo(0, 600));
    // Keeps scrolling, because the first movement may come before the page listens.
    const further = () => page.evaluate(() => window.scrollBy(0, 20)).then(width);
    if (phone) await expect.poll(further).toBeLessThan(full * 0.6);
    else expect(await width()).toBe(full);
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect.poll(width).toBe(full);
  }
});

test("the switch can be dragged to the other version, and dragging back changes nothing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./classic/");
  const from = (await switchOf(page).getByText("Classic").boundingBox())!;
  const to = (await switchOf(page).getByText("New").boundingBox())!;
  const middle = (box: typeof from) => [box.x + box.width / 2, box.y + box.height / 2] as const;
  await page.mouse.move(...middle(from));
  await page.mouse.down();
  await expect(switchOf(page)).toHaveAttribute("data-lifted", "true");
  await page.mouse.move(...middle(to), { steps: 5 });
  await expect(switchOf(page)).toHaveAttribute("data-chosen", "new");
  await page.mouse.move(...middle(from), { steps: 5 });
  await page.mouse.up();
  await expect(switchOf(page)).toHaveAttribute("data-chosen", "classic");
  await expect(switchOf(page)).not.toHaveAttribute("data-lifted");
  await expect(page).toHaveURL(/\/classic\/$/);
  await page.mouse.down();
  await page.mouse.move(...middle(to), { steps: 5 });
  await page.mouse.up();
  await expect(page).toHaveURL(HOME);
});

test("the classic version works as before", async ({ page, request }) => {
  await page.goto("./classic/");
  await expect(page.locator("#project h2")).toHaveCount(7);
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  const resume = await page.getByRole("link", { name: "Resume" }).getAttribute("href");
  expect((await request.get(new URL(resume!, page.url()).href)).status()).toBe(200);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    // The side menu waits past the right edge, so the page must not scroll to it.
    expect(await page.evaluate(() => getComputedStyle(document.body).overflowX)).toBe("hidden");
    expect(await page.evaluate(() => document.querySelector("main")!.getBoundingClientRect().right)).toBeLessThanOrEqual(width);
  }
});
