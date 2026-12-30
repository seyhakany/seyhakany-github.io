import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const card = "[data-side]";

test("the name card turns over by click, keyboard and drag", async ({ page }) => {
  await page.goto("./card/");
  const side = page.locator(card);
  await expect(page.locator("[data-card-3d] canvas")).toHaveCount(1, { timeout: 20_000 });
  await expect(side).toHaveAttribute("data-side", "front");
  await side.click();
  await expect(side).toHaveAttribute("data-side", "back");
  await page.getByRole("button", { name: "Turn the card over" }).focus();
  await page.keyboard.press("Enter");
  await expect(side).toHaveAttribute("data-side", "front");
  // Lets the turn finish, so the box is the card's resting place.
  await page.waitForTimeout(1500);

  const box = (await side.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.9, y, { steps: 12 });
  await page.mouse.up();
  await expect(side).toHaveAttribute("data-side", "back");
});

test("the name card page is accessible, fits, and its files load", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("response", (response) => response.status() >= 400 && problems.push(response.url()));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./card/");

  for (const name of ["Save contact", "PDF with bleed"]) {
    const href = new URL((await page.getByRole("link", { name }).getAttribute("href"))!, page.url()).href;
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

test("the card leans when the phone tilts", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Only phones tilt");
  await page.goto("./card/");
  await expect(page.locator("[data-card-3d]")).toBeVisible({ timeout: 20_000 });
  const side = page.locator(card);
  const tilt = (beta: number, gamma: number) =>
    page.evaluate((pose) => window.dispatchEvent(new DeviceOrientationEvent("deviceorientation", { alpha: 0, ...pose })), {
      beta,
      gamma,
    });
  await tilt(45, 0);
  await tilt(60, 0);
  await expect.poll(() => side.evaluate((element) => element.style.transform)).toMatch(/rotateX\(1\d/);
  await expect(page.getByRole("button", { name: "Tilt with my phone" })).toHaveCount(0);
});

test("the flat card works without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("./card/");
  await page.getByRole("button", { name: "Turn the card over" }).click();
  await expect(page.locator(card)).toHaveAttribute("data-side", "back");
  await page.waitForTimeout(1500);
  await expect(page.locator("[data-card-3d]")).toHaveCount(0);
});

test("no detail on the card touches the QR code", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./card/");
  const overlaps = await page.locator(card).evaluate((element) => {
    const code = element.querySelector<SVGPathElement>("[data-qr]")!;
    const qr = code.getBoundingClientRect();
    const quiet = Math.abs(qr.width) * (4 / 33);
    // Both are turned away together, so their overlap on screen matches the one on the card.
    return [...code.parentElement!.querySelectorAll("text")]
      .filter((text) => {
        const box = text.getBoundingClientRect();
        return (
          box.left < qr.right + quiet && box.right > qr.left - quiet && box.top < qr.bottom && box.bottom > qr.top
        );
      })
      .map((text) => text.textContent);
  });
  expect(overlaps).toEqual([]);
});

test("printing gives two A4 pages with eight cards each", async ({ page }) => {
  await page.goto("./card/");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("main")).toBeHidden();
  await expect(page.locator("[data-print-sheets] > div")).toHaveCount(2);
  await expect(page.locator("[data-print-sheets] use")).toHaveCount(16);
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(2);
  expect(pdf).toMatch(/MediaBox\s*\[0 0 59[45][.\d]* 84[12]/);
});
