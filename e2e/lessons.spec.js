// Lessons: an example to run, change, and reset, then Next (R-08, R-09).
import { expect, test } from "./fixtures.js";
import { editor, outputPanel, stepRow, waitForPython } from "./helpers.js";

test("a lesson example runs, can be changed and run again, and Reset example restores it, with output right under it (R-08)", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  await waitForPython(page);

  const original = 'place = "the tech center"\nprint("The crew is at", place)';
  await expect(editor(page)).toHaveValue(original);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(outputPanel(page)).toHaveText("The crew is at the tech center");

  const editorBox = await editor(page).boundingBox();
  const outputBox = await outputPanel(page).boundingBox();
  expect(outputBox.y).toBeGreaterThan(editorBox.y + editorBox.height);
  expect(Math.abs(outputBox.x - editorBox.x)).toBeLessThan(60);

  await editor(page).fill('place = "the corner store"\nprint("The crew is at", place)');
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(outputPanel(page)).toHaveText("The crew is at the corner store");

  await page.getByRole("button", { name: "Reset example" }).click();
  await expect(editor(page)).toHaveValue(original);
});

test("an example with input() uses the Answers box", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  await stepRow(page)
    .getByRole("button", { name: /Lesson 2/ })
    .click();
  await waitForPython(page);
  await expect(page.getByLabel("Answers, one per line")).toHaveValue("Jordan");
  await page.getByLabel("Answers, one per line").fill("Ana");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(outputPanel(page)).toHaveText("What is your name? Ana\nWelcome to the crew, Ana");
});

test("the first checkpoint stays Locked until each lesson is passed with Next, and then lessons can be skipped (R-09)", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  const row = stepRow(page);
  await expect(row.getByText("Checkpoint 1")).toBeVisible();
  await expect(row.getByRole("button", { name: /Checkpoint 1/ })).toHaveCount(0);
  await expect(row.getByRole("listitem").filter({ hasText: "Checkpoint 1" })).toContainText("Locked");

  // Reading lesson 3 first doesn't open the checkpoint. Only Next marks a lesson done.
  await row.getByRole("button", { name: /Lesson 3/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lesson 3: Text and numbers");
  await row.getByRole("button", { name: /Lesson 1/ }).click();

  for (const next of ["Lesson 2: Ask with input", "Lesson 3: Text and numbers"]) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(next);
    await expect(row.getByRole("listitem").filter({ hasText: "Checkpoint 1" })).toContainText("Locked");
  }
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Checkpoint 1: Sign the crew in");
  await expect(row.getByRole("listitem").filter({ hasText: "Lesson 1" })).toContainText("Done");
  await expect(row.getByRole("listitem").filter({ hasText: "Checkpoint 1" })).toContainText("Open");

  // A later visit skips the lessons.
  await page.waitForTimeout(700);
  await page.reload();
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Checkpoint 1: Sign the crew in");
  await row.getByRole("button", { name: /Lesson 1/ }).click();
  await row.getByRole("button", { name: /Checkpoint 1/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Checkpoint 1: Sign the crew in");
});
