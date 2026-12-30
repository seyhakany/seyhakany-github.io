import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** The new version, which is the home page, with or without the sub-path of GitHub Pages. */
const HOME = /^http:\/\/[^/]+\/(seyhakany-github\.io\/)?$/;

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
  await page.goto("./");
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
  await page.goto("./");
  await expect.poll(() => sceneState(page)).toBe("unavailable");
  await expect(page.locator("[data-scene-layer] canvas")).toHaveCount(0);
  await page.getByRole("heading", { name: "KhmerCare" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("img", { name: "KhmerCare home page" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("falls back when the graphics context is lost", async ({ page }) => {
  await page.goto("./");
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
  await page.goto("./");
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
  await page.goto("./");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.getByRole("button", { name: "Switch to light theme" }).press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("link", { name: "About", exact: true }).press("Enter");
  await expect(page.getByRole("link", { name: "About", exact: true })).toHaveAttribute("aria-current", "true", { timeout: 10_000 });
  await page.getByRole("link", { name: "Open project Pathmazing Academy" }).press("Enter");
  await expect(page.getByText("we're here to help you become your best self")).toBeVisible();
});

test("the project menu jumps to a project and marks it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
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
  for (const path of ["./", "./classic/"]) {
    await page.goto(path);
    await page.evaluate(() => navigator.clipboard.writeText(""));
    await page.getByRole("button", { name: "Copy email" }).click();
    await expect(page.getByRole("button", { name: "Email copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^\S+@\S+$/);
  }
});

test("the chosen theme carries over to the other version", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.getByRole("link", { name: "Classic version" }).click();
  await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.getByRole("link", { name: "New version" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

test("a project opens as its own page with an address, and closes again", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const link = page.getByRole("link", { name: "Open project KhmerCare" });
  await link.click();
  const dialog = page.getByRole("dialog", { name: "KhmerCare" });
  await expect(dialog.getByRole("img", { name: "KhmerCare home page on a phone" })).toBeVisible();
  await expect(page).toHaveURL(/\?project=khmercare$/);
  const { violations } = await new AxeBuilder({ page }).include("dialog").analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();
  await expect(page).toHaveURL(HOME);
  // The browser's own buttons work as well.
  await page.goForward();
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toBeHidden();
});

test("a shared project link opens that project, and leads to the next one", async ({ page }) => {
  const problems = watchProblems(page);
  await page.goto("./?project=bquest");
  await expect(page.getByRole("dialog", { name: "BQuest" })).toBeVisible();
  await page.getByRole("button", { name: "Next project KhmerCare" }).click();
  const next = page.getByRole("dialog", { name: "KhmerCare" });
  await expect(next).toBeVisible();
  await next.getByRole("button", { name: "Close project" }).click();
  // The scene draws for the first time here, which takes a while in software.
  await expect(next).toBeHidden({ timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "KhmerCare" })).toBeInViewport();
  await expect(page).toHaveURL(HOME);
  expect(problems).toEqual([]);
});

test("the page can be read in Khmer, also on the next visit", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "ប្តូរទៅភាសាខ្មែរ" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "km");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "ទំនាក់ទំនង" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "អំពីខ្ញុំ" })).toBeAttached();
  await expect(page.locator("html")).toHaveAttribute("lang", "km");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The first screen fades in, and half-faded text has too little contrast.
  await expect(page.getByRole("link", { name: "មើលប្រវត្តិរូប" }).locator("..")).toHaveCSS("opacity", "1");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await page.getByRole("button", { name: "EN, switch to English" }).click();
  await expect(page.getByRole("heading", { name: "About me" })).toBeAttached();
});

/** How much of the space just above the menu is covered with snow, from 0 to 1. */
const snowDepth = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>("canvas[class*=snow]")!;
    const box = document.querySelector("header [data-snow]")!.getBoundingClientRect();
    const scale = canvas.width / window.innerWidth;
    const strip = canvas.getContext("2d")!.getImageData((box.left + 40) * scale, (box.top - 4) * scale, 120 * scale, 4 * scale);
    return strip.data.filter((value, index) => index % 4 === 3 && value > 200).length / (strip.data.length / 4);
  });

for (const way of ["button", "iPhone"]) {
  test(`snow settles in winter and is shaken off with the ${way}`, async ({ page }) => {
    // Without WebGL the snow is the only thing that moves, so slow machines can test it.
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
        return kind.startsWith("webgl") ? null : Reflect.apply(original, this, [kind, ...rest]);
      } as typeof original;
    });
    if (way === "iPhone") {
      // Like Safari there: it refuses until it is asked in answer to a tap.
      await page.addInitScript(() => {
        const ask = () => (navigator.userActivation.isActive ? Promise.resolve("granted") : Promise.reject(new Error("needs a tap")));
        Object.assign(window.DeviceMotionEvent ?? (window.DeviceMotionEvent = class extends Event {} as never), { requestPermission: ask });
      });
    }
    const problems = watchProblems(page);
    await page.clock.setSystemTime(new Date(2027, 0, 10));
    await page.goto("./");
    const button = page.getByRole("button", { name: "Shake off the snow" });
    await expect(button).toBeVisible();
    if (way === "iPhone") {
      await button.click();
      await expect(page.getByText("Now shake your phone")).toBeVisible();
    }
    await expect.poll(() => snowDepth(page), { timeout: 40_000 }).toBeGreaterThan(0.6);
    if (way === "button") await button.click();
    else {
      await page.evaluate(async () => {
        const start = performance.now();
        for (let ms = 0; ms < 1200; ms = performance.now() - start) {
          const force = { x: Math.sin(ms * 0.022) * 16, y: -9.8, z: 0 };
          window.dispatchEvent(Object.assign(new Event("devicemotion"), { accelerationIncludingGravity: force }));
          await new Promise((next) => setTimeout(next, 16));
        }
      });
    }
    await expect.poll(() => snowDepth(page)).toBeLessThan(0.3);
    // The page is read in a later year than it was built.
    expect(problems).toEqual([]);
  });
}

test("the page comes back whole after the splash and after a change of language", async ({ page }) => {
  const problems = watchProblems(page);
  await page.goto("./");
  await expect.poll(() => sceneState(page), { timeout: 30_000 }).toBe("ready");
  const title = page.getByRole("heading", { level: 1 });
  const place = await title.boundingBox();
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).not.toHaveAttribute("data-splash", /.*/, { timeout: 20_000 });
  await expect(page.locator("[data-splash-canvas]")).toHaveCount(0);
  await expect.poll(() => title.boundingBox()).toEqual(place);
  await page.locator("header button[lang=km]").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "km");
  await expect(page.getByRole("link", { name: "មើលប្រវត្តិរូប" })).toBeVisible();
  await expect(page.locator("header button[lang=en]")).toBeVisible();
  expect(problems).toEqual([]);
});

test("the theme changes behind a splash of cubes, which then leaves nothing behind", async ({ page }) => {
  const problems = watchProblems(page);
  // A small page and a clock of its own, because software graphics are far too slow for the real one.
  await page.setViewportSize({ width: 360, height: 480 });
  await page.clock.install({ time: new Date(2027, 5, 10) });
  await page.goto("./");
  const html = page.locator("html");
  await expect(async () => {
    await page.clock.runFor(100);
    await expect(html).toHaveAttribute("data-splash-ready", /.*/, { timeout: 50 });
  }).toPass({ timeout: 40_000 });
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 200));
  await page.getByRole("button", { name: "Switch to light theme" }).dispatchEvent("click");
  await expect(html).toHaveAttribute("data-splash");
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.clock.runFor(700);
  await expect(page.locator("[data-splash-canvas]")).toHaveCount(1);
  await page.clock.runFor(1500);
  await expect(html).not.toHaveAttribute("data-splash");
  await expect(page.locator("[data-splash-canvas]")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("there is no snow in summer or with reduced motion", async ({ page }) => {
  const button = page.getByRole("button", { name: "Shake off the snow" });
  await page.clock.setSystemTime(new Date(2027, 5, 10));
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(button).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.setSystemTime(new Date(2027, 0, 10));
  await page.reload();
  await page.waitForTimeout(500);
  await expect(button).toHaveCount(0);
});

test("a 3D project screen turns when dragged and opens when tapped", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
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
  await page.goto("./");
  await expect.poll(() => sceneState(page), { timeout: 30_000 }).toBe("ready");
  await page.evaluate((index) => {
    document.querySelector(`[data-stage="${index}"]`)?.scrollIntoView({ block: "center", behavior: "instant" });
  }, stage);
  await page.waitForTimeout(1500);
  const { width, height } = page.viewportSize()!;
  return { wide: width >= 900, width, height };
}

test("the phone beside a project opens its page", async ({ page }) => {
  const { wide, width, height } = await openAt(page, 6);
  await page.mouse.click(...(wide ? ([width * 0.08, height * 0.65] as const) : ([48, height * 0.38] as const)));
  const dialog = page.getByRole("dialog", { name: "KhmerCare" });
  await expect(dialog.getByRole("img", { name: "KhmerCare home page on a phone" })).toBeVisible();
});

test("the tiles write a visitor's name", async ({ page }) => {
  const { wide, width, height } = await openAt(page, 12);
  const clip = wide
    ? { x: width * 0.5, y: height * 0.2, width: width * 0.45, height: height * 0.6 }
    : { x: 0, y: height * 0.1, width, height: height * 0.3 };
  const before = await page.screenshot({ clip });
  await page.getByLabel("Write your name with the tiles").fill("Sok");
  await expect.poll(async () => (await page.screenshot({ clip })).equals(before)).toBe(false);
  await page.screenshot({ path: test.info().outputPath("name.png") });
});

test("a career step names its role when tapped", async ({ page }) => {
  const { wide, width, height } = await openAt(page, 8);
  const role = page.locator("[data-role-label]");
  await expect(role).toHaveText("Senior frontend developer");
  await page.mouse.click(...(wide ? ([width * 0.55, height * 0.68] as const) : ([width * 0.22, height * 0.43] as const)));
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
  await page.goto("./");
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
  await page.goto("./");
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
    await page.goto("./");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

for (const theme of ["dark", "light"]) {
  test(`has no detectable accessibility problems in the ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./");
    if (theme === "light") await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect.poll(() => sceneState(page), { timeout: 30_000 }).toBe("ready");
    await page.addStyleTag({ content: "[data-reveal]{opacity:1!important;transform:none!important}" });
    await page.waitForTimeout(400);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
  });
}

test("old addresses of the new version lead to the home page and keep their project", async ({ page }) => {
  await page.goto("./new/?project=bquest");
  await expect(page.getByRole("dialog", { name: "BQuest" })).toBeVisible();
  await expect(page).not.toHaveURL(/\/new\//);
});

test("petals fall around Khmer New Year, without the snow button", async ({ page }) => {
  await page.clock.setSystemTime(new Date(2027, 3, 14));
  await page.goto("./");
  await expect(page.locator("canvas[data-petals]")).toBeAttached();
  await expect(page.getByRole("button", { name: "Shake off the snow" })).toHaveCount(0);
});

test("the numbers in About end at their real values", async ({ page }) => {
  await page.goto("./");
  const facts = page.locator("[aria-labelledby=about-title] strong");
  await expect(facts.first()).toHaveText("0+");
  await page.evaluate(() => document.querySelector("[aria-labelledby=about-title] strong")?.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(facts).toHaveText(["7+", "7"], { timeout: 15_000 });
});

test("the buttons of the first screen stay clear of the version switch", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [[375, 553], [390, 664], [412, 839]]) {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    const button = (await page.getByRole("link", { name: /View résumé/ }).boundingBox())!;
    const bar = (await page.getByRole("navigation", { name: "Portfolio version" }).boundingBox())!;
    expect(button.y + button.height, `${width} by ${height}`).toBeLessThan(bar.y);
    await page.goto("./classic/");
    const job = (await page.getByText("SENIOR FRONTEND DEVELOPER", { exact: true }).boundingBox())!;
    expect(job.y + job.height, `classic, ${width} by ${height}`).toBeLessThan(bar.y);
  }
});

test("the next project slides in from the side", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      const transition = start(update);
      void transition.ready.then(() => {
        const names = document.getAnimations().map((animation) => (animation as CSSAnimation).animationName);
        document.documentElement.dataset.slides = names.filter((name) => name?.startsWith("beside")).sort().join(" ");
      });
      return transition;
    };
  });
  await page.goto("./?project=bquest");
  await page.getByRole("button", { name: "Next project KhmerCare" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-slides", "beside-left beside-right");
  await expect(page.getByRole("dialog", { name: "KhmerCare" })).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-turn");
});
