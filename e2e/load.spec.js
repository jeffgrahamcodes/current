// INT-01: Python loads in a worker, from the game's own site, under the real CSP.
import { expect, test } from "./fixtures.js";
import { waitForPython } from "./helpers.js";

test("the worker loads Pyodide from /pyodide/0.26.4/ under the CSP and reports ready (R-01, concern 9)", async ({
  page,
  guard,
}) => {
  const response = await page.goto("/");
  expect(response.headers()["content-security-policy"]).toContain("script-src 'self' 'wasm-unsafe-eval'");
  expect(response.headers()["content-security-policy"]).not.toContain("'unsafe-eval'");

  await expect(page.locator("html")).toHaveAttribute("data-python", "ready", { timeout: 60_000 });

  expect(page.workers().length).toBeGreaterThan(0);
  const pyodideFiles = guard.requests.filter((url) => new URL(url).pathname.startsWith("/pyodide/0.26.4/"));
  expect(pyodideFiles.some((url) => url.endsWith("/pyodide.asm.wasm"))).toBe(true);
  expect(pyodideFiles.some((url) => url.endsWith("/python_stdlib.zip"))).toBe(true);
});

test("the request guard catches a request and a console error made from inside a worker (risk 4)", async ({
  page,
  context,
  guard,
}) => {
  // A test-only page, served through routes so it isn't part of the game.
  await context.route("**/__guard-check.html", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><title>Guard check</title><script src="/__guard-check.js"></script>',
    }),
  );
  await context.route("**/__guard-check.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: 'new Worker("/__guard-worker.js");' }),
  );
  await context.route("**/__guard-worker.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: 'fetch("https://offsite.invalid/ping").catch(() => {}); console.error("guard check from the worker");',
    }),
  );
  await context.route("https://offsite.invalid/**", (route) =>
    route.fulfill({ body: "ok", headers: { "Access-Control-Allow-Origin": "*" } }),
  );

  await page.goto("/__guard-check.html");

  await expect.poll(() => guard.badRequests).toContain("GET https://offsite.invalid/ping");
  await expect.poll(() => guard.consoleErrors).toContain("guard check from the worker");

  // Both were planted on purpose, so clear them before the guard's own check runs.
  guard.badRequests.length = 0;
  guard.consoleErrors.length = 0;
});

test("before Python is ready, run buttons are disabled and read Python is loading, and the lesson text is readable (R-02)", async ({
  page,
  context,
}) => {
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  await context.route("**/pyodide/0.26.4/pyodide.asm.wasm", async (route) => {
    await held;
    await route.continue();
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lesson 1: Say it with print");
  await expect(page.getByText("A variable is a name that holds a value.")).toBeVisible();
  const run = page.getByRole("button", { name: "Python is loading" });
  await expect(run).toBeVisible();
  await expect(run).toBeDisabled();
  await expect(page.getByRole("button", { name: "Run", exact: true })).toHaveCount(0);

  release();
  await waitForPython(page);
  await expect(page.getByRole("button", { name: "Run", exact: true })).toBeEnabled();
});

test("lesson 1's example becomes ready to run with no sign-in, and the time is logged (R-01)", async ({ page }) => {
  const opened = Date.now();
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("button", { name: "Run", exact: true })).toBeEnabled({ timeout: 60_000 });
  const ms = Date.now() - opened;
  test.info().annotations.push({ type: "local load", description: `${ms} ms` });
  console.log(`Local baseline: lesson 1 ready to run in ${ms} ms`);
  await expect(page.getByText(/sign in/i)).toHaveCount(0);
});
