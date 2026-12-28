import { defineConfig, devices } from "@playwright/test";

const port = 3210;
const basePath = process.env.PAGES_BASE_PATH ?? "";
// Software WebGL, so the scene also runs on machines without a GPU.
const launchOptions = {
  // Set this to use an already installed Chromium instead of Playwright's own download.
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
};

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  workers: 2,
  reporter: "list",
  use: { baseURL: `http://localhost:${port}${basePath}/`, launchOptions },
  webServer: {
    command: "node scripts/serve-out.mjs",
    env: { PORT: String(port), PAGES_BASE_PATH: basePath },
    port,
    reuseExistingServer: false,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
});
