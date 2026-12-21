// npm run dev: Vite's dev server serves game/ as it is, and the game loads in it
// (docs/TECH_STACK.md). Vite doesn't send the real headers, so every other test runs
// against scripts/serve.mjs; this one checks only that the page and Python load under Vite.
// It uses Playwright's own test, not ./fixtures.js, because the dev server is on a
// different origin from baseURL.
import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

let server;

test.beforeAll(async () => {
  // The same as "vite game", which is what npm run dev runs.
  server = await createServer({
    root: fileURLToPath(new URL("../game", import.meta.url)),
    logLevel: "silent",
    server: { host: "127.0.0.1", port: 5180, strictPort: false },
  });
  await server.listen();
});

test.afterAll(async () => {
  await server?.close();
});

test("the game loads under npm run dev (Vite), with Python ready and no errors", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(server.resolvedUrls.local[0]);
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-python", "ready", { timeout: 60_000 });
  expect(errors).toEqual([]);
});
