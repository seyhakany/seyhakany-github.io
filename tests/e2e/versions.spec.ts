import { expect, test, type Page } from "@playwright/test";

/** Collects anything the page reports as broken. */
function watchProblems(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("response", (response) => response.status() >= 400 && problems.push(response.url()));
  return problems;
}

/** Records which animations the browser plays on arrival at each page. */
async function watchTurns(page: Page) {
  const turns: string[][] = [];
  await page.exposeFunction("recordTurn", (names: string[]) => turns.push(names));
  await page.addInitScript(() => {
    const { recordTurn } = window as unknown as { recordTurn: (names: string[]) => void };
    window.addEventListener("pagereveal", async (event) => {
      const { viewTransition } = event as Event & { viewTransition: ViewTransition | null };
      await viewTransition?.ready;
      const names = document
        .getAnimations()
        .flatMap((animation) => (animation instanceof CSSAnimation ? animation.animationName : []))
        .filter((name) => name.startsWith("turn-"));
      recordTurn(names.sort());
    });
  });
  return turns;
}

test("switches from the classic version to the new one and back with a page turn", async ({ page }) => {
  const problems = watchProblems(page);
  const turns = await watchTurns(page);
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("CHHENG SEYHAKANY");
  await page.getByRole("link", { name: "See the new version" }).click();
  await expect(page).toHaveURL(/\/new\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Seyhakany Chheng");
  // The intro may be covering the button; any key ends it.
  await page.waitForTimeout(1500);
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Classic version" }).click();
  await expect(page.getByRole("link", { name: "See the new version" })).toBeVisible();
  await expect.poll(() => turns).toEqual([[], ["turn-away", "turn-in"], ["turn-away", "turn-in"]]);
  expect(problems).toEqual([]);
});

test("switches without the page turn for people who prefer reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const turns = await watchTurns(page);
  await page.goto("./");
  await page.getByRole("link", { name: "See the new version" }).click();
  await expect(page).toHaveURL(/\/new\/$/);
  await expect.poll(() => turns).toEqual([[], []]);
});

test("the classic version works as before", async ({ page, request }) => {
  await page.goto("./");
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
