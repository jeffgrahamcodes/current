// Checkpoints: Try, Check, hints, the worked solution, and points (INT-03, INT-05).
import { expect, test } from "./fixtures.js";
import {
  C1_STARTER,
  SOLUTIONS,
  STORY,
  STORY_PASSED,
  answersBox,
  check,
  editor,
  keeperBox,
  openCheckpoint,
  outputPanel,
  pointsChip,
  readSaved,
  resultBox,
  stepRow,
  waitForPython,
  writeCode,
} from "./helpers.js";

const NOT_QUITE = ['name = input("Name: ")', 'print("Crew member:" + name)', 'print("Status: ready")'];

test.beforeEach(async ({ page }) => {
  await openCheckpoint(page, 1);
});

test("twenty Trys show no hint button and change no points (R-10, R-19)", async ({ page }) => {
  await writeCode(page, NOT_QUITE);
  for (let i = 0; i < 20; i++) {
    await page.getByRole("button", { name: "Try", exact: true }).click();
    await expect(page.getByRole("button", { name: "Try", exact: true })).toBeEnabled();
  }
  await expect(outputPanel(page)).toContainText("Crew member:Jordan");
  await expect(page.getByRole("button", { name: /Show a hint/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /worked solution/ })).toHaveCount(0);
  await expect(pointsChip(page)).toHaveText("Pioneer Points 0");
  await expect(page.getByText("From Try. Try never counts as a Check.")).toBeVisible();
});

test("no hint shows before a Check, and after a Check that doesn't pass each click shows one more (R-19)", async ({
  page,
}) => {
  await expect(page.getByText("Hints show up here if a Check doesn't pass.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Show a hint/ })).toHaveCount(0);
  await expect(page.getByRole("listitem").filter({ hasText: /^Hint 1/ })).toHaveCount(0);

  await writeCode(page, NOT_QUITE);
  await check(page);
  await expect(page.getByRole("listitem").filter({ hasText: /^Hint 1/ })).toHaveCount(0);

  for (let n = 1; n <= 3; n++) {
    await page.getByRole("button", { name: `Show a hint (${n} of 3)` }).click();
    await expect(page.getByRole("listitem").filter({ hasText: /^Hint \d/ })).toHaveCount(n);
  }
  await expect(page.getByRole("button", { name: /Show a hint/ })).toHaveCount(0);
  await expect(page.getByText("A comma in print() puts one space between the parts.", { exact: false })).toBeVisible();
});

test("a Check that doesn't pass shows the answers, the expected lines, the scholar's lines, the missing line, and the near match (R-13)", async ({
  page,
}) => {
  await writeCode(page, NOT_QUITE);
  await check(page);
  const result = resultBox(page);
  await expect(result.getByRole("heading", { name: "Not yet" })).toBeVisible();
  await expect(result).toContainText("Answer set 1 of 3 didn't match.");
  await expect(result.getByRole("list", { name: "Answers it used" })).toHaveText("Jordan");
  await expect(result.getByRole("list", { name: "Lines the Check looks for" }).getByRole("listitem")).toHaveText([
    "Crew member: Jordan",
    "Status: ready",
  ]);
  await expect(result.getByRole("list", { name: "Lines your code printed" }).getByRole("listitem")).toHaveText([
    "Crew member:Jordan",
    "Status: ready",
  ]);
  await expect(result).toContainText("First line it couldn't find:");
  await expect(result.locator(".missing")).toHaveText("Crew member: Jordan");
  await expect(result.locator(".near")).toContainText("Crew member:Jordan");
  expect(await result.locator(".near .caret").textContent()).toBe(" ".repeat(12) + "^");
  await expect(outputPanel(page)).toHaveText("Name: Jordan\nCrew member:Jordan\nStatus: ready");
  await expect(page.getByText("From Check, answer set 1 of 3.")).toBeVisible();
});

test("a Check that hits an error lets Keeper explain it (R-13)", async ({ page }) => {
  await writeCode(page, ['name = input("Name: ")', 'print("Crew member:", nme)']);
  await check(page);
  await expect(resultBox(page)).toContainText("stopped with an error");
  await expect(keeperBox(page)).toContainText("Python doesn't know the name nme on line 2.");
});

test("checking unchanged code shows the same result with a note, and the count doesn't change (R-41)", async ({
  page,
}) => {
  await writeCode(page, NOT_QUITE);
  await check(page);
  await expect(resultBox(page)).not.toContainText("doesn't count again");
  await editor_append_blank_lines(page);
  for (let i = 0; i < 3; i++) {
    await check(page);
    await expect(resultBox(page)).toContainText(
      "This code is the same as your last Check, so this Check doesn't count again.",
    );
    await expect(resultBox(page)).toContainText("Answer set 1 of 3 didn't match.");
  }
  await expect(page.getByRole("button", { name: /worked solution/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Show a hint (1 of 3)" })).toBeVisible();
});

async function editor_append_blank_lines(page) {
  await writeCode(page, [...NOT_QUITE.map((line) => line + "   "), "", ""]);
}

test("after three Checks that don't pass, the worked solution opens with a warning, and a passing Check marks it Reviewed (R-20, R-15)", async ({
  page,
}) => {
  for (const line of ['print("one")', 'print("two")', 'print("three")']) {
    await writeCode(page, [line]);
    await check(page);
  }
  const open = page.getByRole("button", { name: "See the worked solution" });
  await expect(open).toBeVisible();

  await open.click();
  const dialog = page.getByRole("dialog", { name: "Open the worked solution?" });
  await expect(dialog).toContainText(
    "If you open the worked solution, this checkpoint is marked Reviewed and earns 0 Pioneer Points. You still finish it with a Check.",
  );
  await dialog.getByRole("button", { name: "Keep working" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("region", { name: "Worked solution" })).toHaveCount(0);

  await open.click();
  await page
    .getByRole("dialog", { name: "Open the worked solution?" })
    .getByRole("button", { name: "Open the solution" })
    .click();
  const solution = page.getByRole("region", { name: "Worked solution" });
  await expect(solution).toContainText('print("Crew member:", name)');
  await expect(solution.locator("textarea, [contenteditable='true']")).toHaveCount(0);
  await expect(stepRow(page).getByRole("listitem").filter({ hasText: "Checkpoint 1" })).toContainText("Open");

  await writeCode(page, SOLUTIONS.c1);
  await check(page);
  await expect(resultBox(page).getByRole("heading", { name: "Check passed" })).toBeVisible();
  await expect(resultBox(page)).toContainText("This checkpoint is marked Reviewed. It earns 0 Pioneer Points.");
  // The center line shows for Reviewed too (R-42).
  await expect(resultBox(page)).toContainText(STORY_PASSED.c1);
  await expect(stepRow(page).getByRole("listitem").filter({ hasText: "Checkpoint 1" })).toContainText(
    "Reviewed, 0 points",
  );
  await expect(stepRow(page).getByRole("listitem").filter({ hasText: "Checkpoint 2" })).toContainText("Open");
  await expect(pointsChip(page)).toHaveText("Pioneer Points 0");
});

test("the header total matches the points table, and How points work explains it (R-22, R-21)", async ({ page }) => {
  await writeCode(page, SOLUTIONS.c1);
  await check(page);
  await expect(resultBox(page)).toContainText("You earned 10 Pioneer Points.");
  await expect(pointsChip(page)).toHaveText("Pioneer Points 10");

  // Checking again after passing never adds points.
  await check(page);
  await expect(pointsChip(page)).toHaveText("Pioneer Points 10");

  // Lessons and checkpoints take turns, so the next step after Checkpoint 1 is Lesson 3 (CP-2).
  await resultBox(page).getByRole("button", { name: "Go to the next step" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lesson 3: Join text with +");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Checkpoint 2: Post the jobs");
  await writeCode(page, ['name = input("Name: ")', 'job = input("Job: ")', 'print(name, "is on", job, ".")']);
  await answersBox(page).fill("Jordan\nwiring");
  await check(page);
  await writeCode(page, SOLUTIONS.c2);
  await check(page);
  await expect(resultBox(page)).toContainText("You earned 7 Pioneer Points.");
  await expect(pointsChip(page)).toHaveText("Pioneer Points 17");

  await page.getByRole("button", { name: "How points work" }).click();
  const dialog = page.getByRole("dialog", { name: "How points work" });
  await expect(dialog).toContainText("Pass on your first Check: 10 points.");
  await expect(dialog).toContainText("Pass on a later Check: 5 points.");
  await expect(dialog).toContainText("2 more points");
  await expect(dialog).toContainText("0 points");
  await expect(dialog).toContainText("Try is free practice. It never counts as a Check.");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

// A Check can run for up to 4.5 seconds. Hints, the worked solution, and the step row
// stay usable while it runs, so its result must not undo what the scholar did meanwhile.

const ENDLESS = ["while True:", "    pass"];
const TIMEOUT_LINE = "I stopped your code after about 5 seconds.";

async function startLongCheck(page) {
  await writeCode(page, ENDLESS);
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-python", "running");
}

// Fails the test if the Check already ended, since then nothing happened during it.
async function expectStillRunning(page) {
  expect(await page.locator("html").getAttribute("data-python")).toBe("running");
}

async function waitForCheckToEnd(page) {
  await expect(keeperBox(page)).toContainText(TIMEOUT_LINE, { timeout: 8_000 });
  await expect(page.getByRole("button", { name: "Check", exact: true })).toBeEnabled({ timeout: 60_000 });
}

test("a hint opened while a Check runs stays open after the Check ends, and counts for points (R-19, INT-05)", async ({
  page,
}) => {
  await writeCode(page, NOT_QUITE);
  await check(page);
  await startLongCheck(page);
  await page.getByRole("button", { name: "Show a hint (1 of 3)" }).click();
  const hints = page.getByRole("listitem").filter({ hasText: /^Hint \d/ });
  await expect(hints).toHaveCount(1);
  await expectStillRunning(page);

  await waitForCheckToEnd(page);
  await expect(hints).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Show a hint (2 of 3)" })).toBeVisible();

  // Two Checks that didn't pass and one hint: 5 points, with no bonus.
  await writeCode(page, SOLUTIONS.c1);
  await check(page);
  await expect(resultBox(page)).toContainText("You earned 5 Pioneer Points.");
  await expect(pointsChip(page)).toHaveText("Pioneer Points 5");
});

test("the worked solution opened while a Check runs stays open, and passing marks it Reviewed (R-20, INT-05)", async ({
  page,
}) => {
  for (const line of ['print("one")', 'print("two")', 'print("three")']) {
    await writeCode(page, [line]);
    await check(page);
  }
  await startLongCheck(page);
  await page.getByRole("button", { name: "See the worked solution" }).click();
  await page
    .getByRole("dialog", { name: "Open the worked solution?" })
    .getByRole("button", { name: "Open the solution" })
    .click();
  const solution = page.getByRole("region", { name: "Worked solution" });
  await expect(solution).toBeVisible();
  await expectStillRunning(page);

  await waitForCheckToEnd(page);
  await expect(solution).toBeVisible();
  await expect(page.getByRole("button", { name: "See the worked solution" })).toHaveCount(0);

  await writeCode(page, SOLUTIONS.c1);
  await check(page);
  await expect(resultBox(page)).toContainText("This checkpoint is marked Reviewed. It earns 0 Pioneer Points.");
  await expect(stepRow(page).getByRole("listitem").filter({ hasText: "Checkpoint 1" })).toContainText(
    "Reviewed, 0 points",
  );
  await expect(pointsChip(page)).toHaveText("Pioneer Points 0");
});

test("a Check still counts when the scholar moves to another step while it runs (INT-05)", async ({ page }) => {
  await startLongCheck(page);
  await stepRow(page)
    .getByRole("button", { name: /Lesson 1/ })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lesson 1: Say it with print");
  await expectStillRunning(page);

  // Python is ready again once the Check has timed out and the worker has restarted.
  await waitForPython(page);
  await stepRow(page)
    .getByRole("button", { name: /Checkpoint 1/ })
    .click();
  await expect(page.getByRole("button", { name: "Show a hint (1 of 3)" })).toBeVisible();
  await page.waitForTimeout(1_000);
  expect((await readSaved(page)).chapters.ch1.checkpoints.c1).toMatchObject({ failedChecks: 1, passed: false });
});

// Story lines (R-42, CP-1).

test("each checkpoint opens with its story line above the task (R-42)", async ({ page }) => {
  for (const n of [1, 2, 3]) {
    if (n > 1) await openCheckpoint(page, n);
    const task = page.getByRole("region", { name: new RegExp(`Checkpoint ${n}:`) });
    const story = task.getByText(STORY[`c${n}`], { exact: false });
    const taskEnd = task.getByText("Your lines should look like the example run.", { exact: false });
    await expect(story).toBeVisible();
    const storyBox = await story.boundingBox();
    expect(storyBox.y + storyBox.height).toBeLessThanOrEqual((await taskEnd.boundingBox()).y);
  }
});

test("a passing Check shows the center line before the points, and again on a Check after it passed (R-42)", async ({
  page,
}) => {
  await writeCode(page, SOLUTIONS.c1);
  await check(page);
  const result = resultBox(page);
  await expect(result).toContainText(STORY_PASSED.c1);
  await expect(result).toContainText("You earned 10 Pioneer Points.");
  const text = await result.textContent();
  expect(text.indexOf(STORY_PASSED.c1)).toBeLessThan(text.indexOf("You earned 10 Pioneer Points."));

  await check(page);
  await expect(result).toContainText("This checkpoint already has its points.");
  await expect(result).toContainText(STORY_PASSED.c1);
});

// Starters (R-43, CP-3).

test("each checkpoint starts with its starter code and the first set's answers, and the help fades (R-43)", async ({
  page,
}) => {
  await expect(editor(page)).toHaveValue(C1_STARTER);
  await expect(answersBox(page)).toHaveValue("Jordan");

  await openCheckpoint(page, 2);
  await expect(editor(page)).toHaveValue(
    "# Ask for a name.\n# Ask for a job.\n# Print one line with the name and the job.",
  );
  await expect(answersBox(page)).toHaveValue("Jordan\nwiring");

  await openCheckpoint(page, 3);
  await expect(editor(page)).toHaveValue("");
  await expect(answersBox(page)).toHaveValue("3\n4");
});

// Free Checks (R-41, CP-6).

const NOTHING_YET = "Nothing to check yet";
const FREE_NOTE = "Add your own code first, then press Check. This Check didn't count, so your points stay the same.";

async function expectFree(page) {
  const result = resultBox(page);
  await expect(result.getByRole("heading", { name: NOTHING_YET })).toBeVisible();
  await expect(result).toContainText(FREE_NOTE);
  await expect(page.getByRole("button", { name: /Show a hint/ })).toHaveCount(0);
  await expect(pointsChip(page)).toHaveText("Pioneer Points 0");
}

test("a Check on the unchanged starter, an emptied editor, or only comments is free (R-41)", async ({ page }) => {
  // A Try first, so the output and Keeper have something to keep.
  await writeCode(page, ['print("Checking")', "print(nme)"]);
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(keeperBox(page)).toContainText("Python doesn't know the name nme on line 2.");

  await editor(page).fill(C1_STARTER);
  await check(page);
  await expectFree(page);
  await expect(resultBox(page).getByRole("heading", { name: "Not yet" })).toHaveCount(0);
  await expect(outputPanel(page)).toHaveText("Checking");
  await expect(page.getByText("From Try. Try never counts as a Check.")).toBeVisible();
  await expect(keeperBox(page)).toContainText("Python doesn't know the name nme on line 2.");

  // Spaces at the end of a line and blank lines don't count as changes.
  await editor(page).fill("\n" + C1_STARTER.split("\n").join("   \n\n") + "\n");
  await check(page);
  await expectFree(page);

  await editor(page).fill("");
  await check(page);
  await expectFree(page);

  await writeCode(page, ["# Ask for the name.", "    # Then print it."]);
  await check(page);
  await expectFree(page);

  await page.waitForTimeout(700);
  expect((await readSaved(page)).chapters.ch1.checkpoints.c1).toBeUndefined();

  // The next Check that doesn't pass counts as the first.
  await writeCode(page, NOT_QUITE);
  await check(page);
  await expect(resultBox(page).getByRole("heading", { name: "Not yet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Show a hint (1 of 3)" })).toBeVisible();
  await page.waitForTimeout(700);
  expect((await readSaved(page)).chapters.ch1.checkpoints.c1).toMatchObject({ failedChecks: 1, passed: false });
});

// Keeper when code runs but never reads the answers (R-44, CP-4).

const NO_INPUT_LINE = "Your code never calls input(), so it can't read the answers.";

test("code that never calls input() gets Not yet on answer set 2, with Keeper's no-input line (R-44)", async ({
  page,
}) => {
  await writeCode(page, ['name = "Jordan"', 'print("Crew member:", name)', 'print("Status: ready")']);
  await check(page);
  await expect(resultBox(page).getByRole("heading", { name: "Not yet" })).toBeVisible();
  await expect(resultBox(page)).toContainText("Answer set 2 of 3 didn't match.");
  await expect(keeperBox(page)).toContainText(NO_INPUT_LINE);
  await expect(keeperBox(page)).not.toContainText("main.py, line");

  // A passing Check shows no Keeper line.
  await writeCode(page, SOLUTIONS.c1);
  await check(page);
  await expect(resultBox(page).getByRole("heading", { name: "Check passed" })).toBeVisible();
  await expect(keeperBox(page)).toBeHidden();
});

test("code that calls input() but prints Jordan anyway gets Not yet without the no-input line (R-44)", async ({
  page,
}) => {
  await writeCode(page, ['name = input("Name: ")', 'print("Crew member: Jordan")', 'print("Status: ready")']);
  await check(page);
  await expect(resultBox(page)).toContainText("Answer set 2 of 3 didn't match.");
  await expect(keeperBox(page)).toBeHidden();
  await expect(page.getByText(NO_INPUT_LINE)).toHaveCount(0);
});
