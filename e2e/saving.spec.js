// Saving and sharing progress (INT-06).
import { encodeSaveCode } from "../game/js/savecode.js";
import { OLD_IN_PROGRESS_STATE } from "../tests/js/fixtures.js";
import { expect, test } from "./fixtures.js";
import {
  SOLUTIONS,
  STORAGE_KEY,
  answersBox,
  chapterState,
  editor,
  openCheckpoint,
  passed,
  pointsChip,
  readSaved,
  record,
  seed,
  stepRow,
  waitForPython,
  writeCode,
} from "./helpers.js";

const SAVE_WAIT = 1_000;

async function copySummary(page, context) {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy my progress" }).first().click();
  await expect(page.getByText("Copied. Paste it where your teacher collects work.")).toBeVisible();
  return page.evaluate(() => navigator.clipboard.readText());
}

test("after a refresh, code, answers, lesson progress, checkpoint records, points, and theme are back (R-24)", async ({
  page,
}) => {
  await openCheckpoint(page, 1);
  await writeCode(page, ['name = input("Name: ")', 'print("Crew member:" + name)']);
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByRole("button", { name: "Show a hint (1 of 3)" })).toBeVisible();
  await writeCode(page, SOLUTIONS.c1);
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(pointsChip(page)).toHaveText("Pioneer Points 7");

  // Lessons and checkpoints take turns, so Lesson 3 comes before Checkpoint 2 (CP-2).
  await page.getByRole("button", { name: "Go to the next step" }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Checkpoint 2: Post the jobs");
  await writeCode(page, ['name = input("Name: ")', "# still working"]);
  await answersBox(page).fill("Sam\nthe radio");
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Use dark mode" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.waitForTimeout(SAVE_WAIT);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Checkpoint 2: Post the jobs");
  await expect(editor(page)).toHaveValue('name = input("Name: ")\n# still working');
  await expect(answersBox(page)).toHaveValue("Sam\nthe radio");
  await expect(pointsChip(page)).toHaveText("Pioneer Points 7");
  await expect(stepRow(page).getByRole("listitem").filter({ hasText: "Lesson 3" })).toContainText("Done");
  await expect(stepRow(page).getByRole("listitem").filter({ hasText: "Checkpoint 1" })).toContainText(
    "Earned, 7 points",
  );

  await stepRow(page)
    .getByRole("button", { name: /Checkpoint 1/ })
    .click();
  await expect(editor(page)).toHaveValue(SOLUTIONS.c1.join("\n"));
  const saved = await readSaved(page);
  expect(saved.chapters.ch1.checkpoints.c1).toMatchObject({ failedChecks: 1, passed: true, points: 7, hintsOpened: 0 });
});

test("journal answers save as the scholar types and can be left blank (R-23)", async ({ page, context }) => {
  await seed(
    page,
    chapterState({
      checkpoints: { c1: passed(10), c2: passed(7), c3: passed(0, { solutionViewed: true, failedChecks: 3 }) },
    }),
  );
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Crew journal");
  const first = page.getByLabel(
    "Think about a time today when your code didn't do what you wanted. What did you try first?",
  );
  await first.fill("I read Keeper's line and fixed the quote.");
  await page.waitForTimeout(SAVE_WAIT);
  await page.reload();
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(first).toHaveValue("I read Keeper's line and fixed the quote.");

  await page.getByRole("button", { name: "Finish chapter" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chapter 1 complete");
  await expect(page.getByText("You earned 17 Pioneer Points in this chapter.")).toBeVisible();
  await expect(
    page.getByText("The doors are open, and the crew knows what to fix next.", { exact: false }),
  ).toBeVisible();

  const summary = await copySummary(page, context);
  expect(summary).toContain("> I read Keeper's line and fixed the quote.");
  expect(summary).toContain("What did you already know that helped you today?\n> (left blank)");
  expect(summary).toContain("Count the power: Reviewed, 0 points");
});

test("Copy my progress puts the summary on the clipboard (R-25)", async ({ page, context }) => {
  await openCheckpoint(page, 2);
  const summary = await copySummary(page, context);
  expect(summary.startsWith("Current progress summary\nCopied: ")).toBe(true);
  expect(summary).toContain("Checkpoints passed: 1 of 3");
  expect(summary).toMatch(/\nCUR1\.[A-Za-z0-9_-]+\.[0-9a-f]{8}\n$/);
});

test("with the clipboard blocked, the summary shows selected with Press Ctrl+C to copy (R-25)", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new DOMException("Blocked", "NotAllowedError")) },
    });
  });
  await openCheckpoint(page, 2);
  await page.getByRole("button", { name: "Copy my progress" }).click();
  const dialog = page.getByRole("dialog", { name: "Copy my progress" });
  await expect(dialog).toContainText("Press Ctrl+C to copy.");
  const box = dialog.getByLabel("Your progress summary");
  await expect(box).toBeFocused();
  await expect(box).toHaveValue(/^Current progress summary/);
  const selected = await box.evaluate((el) => el.selectionStart === 0 && el.selectionEnd === el.value.length);
  expect(selected).toBe(true);
});

test("a save code copied in one browser profile restores everything in a fresh one (R-26)", async ({
  page,
  context,
  browser,
  baseURL,
  guard,
}) => {
  await seed(
    page,
    chapterState({
      editors: { c3: { code: 'rooms = int(input("How many rooms? "))', answers: "5\n2" } },
      checkpoints: {
        c1: passed(10),
        c2: passed(7, { failedChecks: 1, lastFailedHash: "0a1b2c3d" }),
        c3: record({ failedChecks: 2, lastFailedHash: "12345678", hintsOpened: 1 }),
      },
      journal: { j1: "Notes with accents: é ñ" },
    }),
  );
  await page.getByRole("button", { name: "Keep going" }).click();
  const summary = await copySummary(page, context);
  const code = summary.split("\n").find((line) => line.startsWith("CUR1."));
  const before = await readSaved(page);

  const fresh = guard.watch(await browser.newContext({ baseURL }));
  const other = await fresh.newPage();
  await other.goto("/");
  await expect(other.getByRole("button", { name: "Start" })).toBeVisible();
  await other.getByRole("button", { name: "Use a save code" }).click();
  const dialog = other.getByRole("dialog", { name: "Use a save code" });
  // A pasted code often wraps across lines.
  await dialog.getByLabel("Paste your save code").fill(code.match(/.{1,50}/g).join("\n"));
  await dialog.getByRole("button", { name: "Load my progress" }).click();
  await expect(other.getByRole("heading", { level: 1 })).toHaveText("Checkpoint 3: Count the power");
  await expect(pointsChip(other)).toHaveText("Pioneer Points 17");
  await expect(editor(other)).toHaveValue('rooms = int(input("How many rooms? "))');
  await expect(answersBox(other)).toHaveValue("5\n2");
  await expect(other.getByRole("button", { name: "Show a hint (2 of 3)" })).toBeVisible();
  await other.waitForTimeout(SAVE_WAIT);
  const after = await readSaved(other);
  expect(after.chapters).toEqual(before.chapters);
  await fresh.close();
});

test("on a device that has progress, a save code asks first, and a bad code changes nothing (R-26)", async ({
  page,
}) => {
  await seed(page, chapterState({ checkpoints: { c1: passed(10) } }));
  const before = await readSaved(page);
  await page.getByRole("button", { name: "Use a save code" }).click();
  const dialog = page.getByRole("dialog", { name: "Use a save code" });

  await dialog.getByLabel("Paste your save code").fill("CUR1.not-a-real-code.12345678");
  await dialog.getByRole("button", { name: "Load my progress" }).click();
  await expect(dialog).toContainText(
    "That save code didn't load. Copy the whole code, from CUR1 to the end, and paste it again.",
  );
  expect(await readSaved(page)).toEqual(before);

  const other = { format: 1, chapters: { ch1: { lessonsDone: ["l1"], editors: {}, checkpoints: {}, journal: {} } } };
  await dialog.getByLabel("Paste your save code").fill(encodeSaveCode(other));
  await dialog.getByRole("button", { name: "Load my progress" }).click();
  await expect(dialog).toContainText("This Chromebook already has saved progress.");
  await dialog.getByRole("button", { name: "Keep what's here" }).click();
  await expect(dialog).toBeHidden();
  expect(await readSaved(page)).toEqual(before);

  await page.getByRole("button", { name: "Use a save code" }).click();
  await dialog.getByLabel("Paste your save code").fill(encodeSaveCode(other));
  await dialog.getByRole("button", { name: "Load my progress" }).click();
  await dialog.getByRole("button", { name: "Replace it" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lesson 2: Ask with input");
  await page.waitForTimeout(SAVE_WAIT);
  expect((await readSaved(page)).chapters).toEqual(other.chapters);
});

test("Start fresh asks first, clears the device, and returns to the start screen (R-27)", async ({ page }) => {
  await openCheckpoint(page, 2);
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Start fresh" }).click();
  const dialog = page.getByRole("dialog", { name: "Start fresh?" });
  await dialog.getByRole("button", { name: "Keep my progress" }).click();
  expect(await readSaved(page)).not.toBeNull();

  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Start fresh" }).click();
  await dialog.getByRole("button", { name: "Clear this Chromebook" }).click();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  await expect(page.getByText("Is this yours?")).toHaveCount(0);
  const keys = await page.evaluate(() => Object.keys(window.localStorage).filter((key) => key.startsWith("current.")));
  expect(keys).toEqual([]);
  await page.waitForTimeout(SAVE_WAIT);
  expect(await page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY)).toBeNull();
});

test("with storage blocked, the game runs and shows the note (R-28)", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });
  });
  await page.goto("/");
  await expect(
    page.getByText("This browser can't save your progress. Use Copy my progress before you close the page."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  await waitForPython(page);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByRole("log", { name: "Output" })).toHaveText("The crew is at the tech center");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(stepRow(page).getByRole("listitem").filter({ hasText: "Lesson 1" })).toContainText("Done");
});

test("progress saved by the three-lesson Chapter 1 opens on the new Lesson 3, with its code and points back (R-45)", async ({
  page,
}) => {
  const old = OLD_IN_PROGRESS_STATE.chapters.ch1;
  await seed(page, old, OLD_IN_PROGRESS_STATE.theme);
  await expect(
    page.getByText("This Chromebook has saved progress: Chapter 1, 1 of 3 checkpoints, 10 Pioneer Points."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lesson 3: Join text with +");
  await expect(pointsChip(page)).toHaveText("Pioneer Points 10");
  const row = stepRow(page);
  await expect(row.getByRole("listitem").filter({ hasText: "Checkpoint 1" })).toContainText("Earned, 10 points");
  await expect(row.getByRole("listitem").filter({ hasText: "Checkpoint 2" })).toContainText("Locked");
  await expect(row.getByRole("listitem").filter({ hasText: "Lesson 4" })).toContainText("Done");

  await row.getByRole("button", { name: /Checkpoint 1/ }).click();
  await expect(editor(page)).toHaveValue(old.editors.c1.code);
  await expect(answersBox(page)).toHaveValue(old.editors.c1.answers);

  // Once the new lesson is done, Checkpoint 2 opens with the code the scholar left there.
  await row.getByRole("button", { name: /Lesson 3/ }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Checkpoint 2: Post the jobs");
  await expect(editor(page)).toHaveValue(old.editors.c2.code);
  await expect(page.getByRole("button", { name: "Show a hint (1 of 3)" })).toBeVisible();
});

test("every visit opens on the start screen, which shows what's saved but never journal text (R-29)", async ({
  page,
}) => {
  await seed(
    page,
    chapterState({
      checkpoints: { c1: passed(10), c2: passed(7) },
      journal: { j1: "A private thought about my code" },
    }),
  );
  await expect(
    page.getByText(
      "This Chromebook has saved progress: Chapter 1, 2 of 3 checkpoints, 17 Pioneer Points. Is this yours?",
    ),
  ).toBeVisible();
  for (const name of ["Keep going", "Start fresh", "Use a save code"]) {
    await expect(page.getByRole("button", { name })).toBeVisible();
  }
  await expect(page.getByText("A private thought", { exact: false })).toHaveCount(0);
  expect(await page.content()).not.toContain("A private thought");
});

// A Check can still be running when the saved state is replaced. Its result belongs to
// the state it started with, so it must not write into the new one.

async function startLongCheck(page) {
  await openCheckpoint(page, 1);
  await writeCode(page, ["while True:", "    pass"]);
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-python", "running");
}

async function expectStillRunning(page) {
  expect(await page.locator("html").getAttribute("data-python")).toBe("running");
}

test("Start fresh while a Check runs leaves the device clear (R-27)", async ({ page }) => {
  await startLongCheck(page);
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Start fresh" }).click();
  await page
    .getByRole("dialog", { name: "Start fresh?" })
    .getByRole("button", { name: "Clear this Chromebook" })
    .click();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  await expectStillRunning(page);

  // Python is ready again once the Check has timed out and the worker has restarted.
  await waitForPython(page);
  await page.waitForTimeout(SAVE_WAIT);
  expect(await page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY)).toBeNull();
  await expect(page.getByText("Is this yours?")).toHaveCount(0);
});

test("a save code loaded while a Check runs keeps the restored progress (R-26)", async ({ page }) => {
  // The save code is made before the Check starts, so the whole restore fits inside its time limit.
  const restored = chapterState({
    checkpoints: { c1: record({ failedChecks: 2, lastFailedHash: "12345678", hintsOpened: 1 }) },
  });
  const saveCode = encodeSaveCode({ format: 1, chapters: { ch1: restored } });
  await startLongCheck(page);
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Use a save code" }).click();
  const dialog = page.getByRole("dialog", { name: "Use a save code" });
  await dialog.getByLabel("Paste your save code").fill(saveCode);
  await dialog.getByRole("button", { name: "Load my progress" }).click();
  await dialog.getByRole("button", { name: "Replace it" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Checkpoint 1: Sign the crew in");
  await expectStillRunning(page);

  await waitForPython(page);
  await page.waitForTimeout(SAVE_WAIT);
  expect((await readSaved(page)).chapters.ch1.checkpoints.c1).toEqual(restored.checkpoints.c1);
  await expect(page.getByRole("button", { name: "Show a hint (2 of 3)" })).toBeVisible();
});
