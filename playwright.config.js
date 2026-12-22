// Playwright runs in the installed Google Chrome against the built game in dist/,
// served by scripts/serve.mjs with the real headers from vercel.json.
// Set BASE_URL to run the same tests against a deployed preview instead.
import { defineConfig } from "@playwright/test";

const port = 4173;
const external = process.env.BASE_URL;

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: true,
  // A stray test.only would skip every other test, so it fails the run instead.
  forbidOnly: true,
  retries: 0,
  // In CI the HTML report is written too, so a failed run can upload it with its traces.
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: external ?? `http://127.0.0.1:${port}`,
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: external
    ? undefined
    : {
        command: "npm run build && node scripts/serve.mjs",
        url: `http://127.0.0.1:${port}/pyodide/0.26.4/pyodide-lock.json`,
        reuseExistingServer: false,
        timeout: 120_000,
        stdout: "ignore",
      },
});
