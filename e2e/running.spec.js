// INT-02 and INT-04: running code from the page.
import { expect, test } from "./fixtures.js";
import { answersBox, keeperBox, openCheckpoint, outputPanel, writeCode } from "./helpers.js";

test.beforeEach(async ({ page }) => {
  await openCheckpoint(page);
});

test("student code runs in the worker, and a running program doesn't block the page (R-04)", async ({ page }) => {
  expect(page.workers().length).toBeGreaterThan(0);
  expect(await page.evaluate(() => typeof globalThis.loadPyodide === "undefined" && !("pyodide" in globalThis))).toBe(
    true,
  );

  await writeCode(page, [
    "import time",
    "start = time.time()",
    "while time.time() - start < 2:",
    "    pass",
    'print("done")',
  ]);
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-python", "running");

  const before = Date.now();
  expect(await page.evaluate(() => 6 * 7)).toBe(42);
  expect(Date.now() - before).toBeLessThan(500);
  await answersBox(page).fill("typed while running");
  await expect(answersBox(page)).toHaveValue("typed while running");

  await expect(outputPanel(page)).toHaveText("done");
});

test("a run shows each prompt with its answer, and the printed lines, in order (R-06)", async ({ page }) => {
  await writeCode(page, [
    'name = input("Name: ")',
    'print("Crew member:", name)',
    'job = input("Job: ")',
    "print(job)",
  ]);
  await answersBox(page).fill("Jordan\nwiring");
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(outputPanel(page)).toHaveText("Name: Jordan\nCrew member: Jordan\nJob: wiring\nwiring");
  await expect(outputPanel(page).locator(".answer")).toHaveText(["Jordan", "wiring"]);
});

test("a runaway print stops at the output limit with Keeper's line, and the page stays usable (R-07)", async ({
  page,
}) => {
  await writeCode(page, ["while True:", '    print("x")']);
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(keeperBox(page)).toContainText("printed a lot of text");
  await expect(page.getByRole("button", { name: "Try", exact: true })).toBeEnabled();

  await writeCode(page, ['print("still here")']);
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(outputPanel(page)).toHaveText("still here");
});

test("a NameError shows its Keeper line, the line number, and Python's own error line (R-16)", async ({ page }) => {
  await writeCode(page, ['name = input("Name: ")', 'print("Crew member:", nme)']);
  await answersBox(page).fill("Jordan");
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(keeperBox(page)).toContainText("Python doesn't know the name nme on line 2.");
  await expect(keeperBox(page).locator("code.raw")).toHaveText(
    "NameError: name 'nme' is not defined. Did you mean: 'name'?",
  );
});

test("an EOFError shows its Keeper line and Python's own error line (R-14, R-16)", async ({ page }) => {
  await writeCode(page, ['name = input("Name: ")', 'job = input("Job: ")']);
  await answersBox(page).fill("Jordan");
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(keeperBox(page)).toContainText("Your code asked for more answers than the Answers box has.");
  await expect(keeperBox(page)).toContainText("line 2");
  await expect(keeperBox(page).locator("code.raw")).toHaveText("EOFError: EOF when reading a line");
  await expect(outputPanel(page)).toHaveText("Name: Jordan\nJob:");
});

test("a built-in with a stray capital shows the capital line and the line number (R-16, CP-5)", async ({ page }) => {
  await writeCode(page, ['name = input("Name: ")', 'Print("Crew member:", name)']);
  await answersBox(page).fill("Jordan");
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(keeperBox(page)).toContainText(
    "Python doesn't know Print on line 2. Capitals matter in Python, so Print and print are different names. Use print, all in lowercase.",
  );
  await expect(keeperBox(page)).toContainText("main.py, line 2");
});

test("curly quotes pasted from a document show the curly line (R-16, CP-5)", async ({ page }) => {
  // The quotes around Hi are curly, as a document makes them.
  await writeCode(page, ['print("Crew member:")', "print(“Hi”)"]);
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(keeperBox(page)).toContainText(
    "Line 2 has a curly quote, which often comes from text pasted from a document. Python only reads straight quotes.",
  );
  await expect(keeperBox(page)).toContainText("main.py, line 2");
});
