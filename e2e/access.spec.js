// INT-09: keyboard, focus, contrast, zoom, and theme.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures.js";
import {
  C1_STARTER,
  SOLUTIONS,
  STORY_PASSED,
  chapterState,
  editor,
  answersBox,
  openCheckpoint,
  passed,
  readSaved,
  resultBox,
  seed,
  stepRow,
  waitForPython,
  writeCode,
} from "./helpers.js";

// What has focus now, and whether it shows a focus ring. The editor's ring is drawn
// on the box around the textarea, so it is checked there.
async function focused(page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    const target = element.closest(".editor") ?? element;
    const style = getComputedStyle(target);
    return {
      // Tab past the last control passes through the page itself before wrapping around.
      isPage: element === document.body || element === document.documentElement,
      label: (element.getAttribute("aria-label") || element.textContent || element.id || element.tagName)
        .trim()
        .slice(0, 40),
      isEditor: element.matches("textarea.code") && Boolean(element.closest(".editor")),
      ring: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2,
    };
  });
}

// Presses Tab until the locator has focus, checking the focus ring at every stop.
// In the code editor, Tab indents, so it presses Esc first to leave (R-33).
async function tabTo(page, locator, max = 80) {
  for (let i = 0; i < max; i++) {
    const now = await focused(page);
    if (now.isEditor) await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    const stop = await focused(page);
    if (stop.isPage) continue;
    expect(stop.ring, `focus ring on "${stop.label}"`).toBe(true);
    if (await locator.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error("Tab never reached the control");
}

async function pressOn(page, locator) {
  await tabTo(page, locator);
  await page.keyboard.press("Enter");
}

test("checkpoint 1, from the start screen to a passing Check, with the keyboard alone (R-33)", async ({ page }) => {
  await page.goto("/");
  await pressOn(page, page.getByRole("button", { name: "Start" }));
  await waitForPython(page);
  for (const heading of ["Lesson 2: Ask with input", "Checkpoint 1: Sign the crew in"]) {
    await pressOn(page, page.getByRole("button", { name: "Next", exact: true }));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  }

  // The editor starts with the starter (CP-3). Fill in its two blank lines, starting from the last.
  await tabTo(page, editor(page));
  await expect(editor(page)).toHaveValue(C1_STARTER);
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowDown");
  // Tab indents, and Shift+Tab takes the indent away.
  await page.keyboard.press("Tab");
  await expect(editor(page)).toHaveValue(C1_STARTER + "    ");
  await page.keyboard.press("Shift+Tab");
  await expect(editor(page)).toHaveValue(C1_STARTER);
  await page.keyboard.type('print("Status: ready")');
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.type('print("Crew member:", name)');
  await expect(editor(page)).toHaveValue(
    [
      "# Ask for the name and save it.",
      'name = input("Name: ")',
      "# Print the crew member line.",
      'print("Crew member:", name)',
      "# Print the status line.",
      'print("Status: ready")',
    ].join("\n"),
  );

  // Esc, then Tab, leaves the editor for the Answers box.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(answersBox(page)).toBeFocused();

  await pressOn(page, page.getByRole("button", { name: "Check", exact: true }));
  await expect(resultBox(page).getByRole("heading", { name: "Check passed" })).toBeVisible();
  await expect(resultBox(page)).toContainText(STORY_PASSED.c1);
  await expect(resultBox(page)).toContainText("You earned 10 Pioneer Points.");
});

test("Ctrl+Enter runs Try and never Check (spec 6.5)", async ({ page }) => {
  await openCheckpoint(page, 1);
  await writeCode(page, SOLUTIONS.c1);
  await editor(page).focus();
  await page.keyboard.press("Control+Enter");
  await expect(page.getByRole("log", { name: "Output" })).toHaveText(
    "Name: Jordan\nCrew member: Jordan\nStatus: ready",
  );
  await expect(page.getByText("From Try. Try never counts as a Check.")).toBeVisible();
  await expect(resultBox(page)).toHaveCount(0);
  await page.waitForTimeout(700);
  expect((await readSaved(page)).chapters.ch1.checkpoints.c1).toBeUndefined();
});

test("dialogs take focus, close on Esc, and give focus back to the button that opened them (spec 6.5)", async ({
  page,
}) => {
  await openCheckpoint(page, 1);
  const more = page.getByRole("button", { name: "More" });
  await tabTo(page, more, 20);
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "More" });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  // Chrome moves focus back as Esc closes the dialog, but the app's close handler,
  // which removes the dialog and focuses the opener, runs a moment later. Wait for it,
  // or the next key can land before that late focus() moves focus back (flaky).
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(more).toBeFocused();

  const points = page.getByRole("button", { name: "How points work" });
  await points.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "How points work" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(points).toBeFocused();

  // A dialog opened from inside More gives focus back to More.
  await more.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("dialog", { name: "More" }).getByRole("button", { name: "Start fresh" }).click();
  await expect(page.getByRole("dialog", { name: "Start fresh?" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(more).toBeFocused();
});

// Every screen and dialog, ready for an axe check.
const SCREENS = {
  "the start screen": async (page) => {
    await page.goto("/");
  },
  "the start screen with saved progress": async (page) => {
    await seed(page, chapterState({ checkpoints: { c1: passed(10) } }));
  },
  "a lesson": async (page) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Start" }).click();
    await waitForPython(page);
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByRole("log", { name: "Output" })).toHaveText("The crew is at the tech center");
  },
  "a checkpoint after a Check, with a hint open and Keeper's line": async (page) => {
    await openCheckpoint(page, 1);
    await editor(page).fill('name = input("Name: ")\nprint("Crew member:" + name)\nprint("Status: ready")');
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await page.getByRole("button", { name: "Show a hint (1 of 3)" }).click();
    await editor(page).fill('name = input("Name: ")\nprint("Crew member:", nme)');
    await page.getByRole("button", { name: "Try", exact: true }).click();
    await expect(page.getByRole("region", { name: "Keeper" })).toBeVisible();
  },
  "a checkpoint with the near-match pointer": async (page) => {
    await openCheckpoint(page, 1);
    await editor(page).fill('name = input("Name: ")\nprint("Crew member:" + name)\nprint("Status: ready")');
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(resultBox(page).locator(".near")).toBeVisible();
  },
  "a passing Check with its center line": async (page) => {
    await openCheckpoint(page, 1);
    await writeCode(page, SOLUTIONS.c1);
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(resultBox(page)).toContainText(STORY_PASSED.c1);
  },
  "a free Check": async (page) => {
    await openCheckpoint(page, 1);
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(resultBox(page).getByRole("heading", { name: "Nothing to check yet" })).toBeVisible();
  },
  "a checkpoint with the worked solution open": async (page) => {
    await seed(
      page,
      chapterState({
        checkpoints: {
          c1: { ...passed(0), passed: false, failedChecks: 3, lastFailedHash: "12345678", solutionViewed: true },
        },
      }),
    );
    await page.getByRole("button", { name: "Keep going" }).click();
    await expect(page.getByRole("region", { name: "Worked solution" })).toBeVisible();
  },
  "the journal": async (page) => {
    await seed(page, chapterState({ checkpoints: { c1: passed(10), c2: passed(7), c3: passed(5) } }));
    await page.getByRole("button", { name: "Keep going" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Crew journal");
  },
  "chapter complete": async (page) => {
    await seed(page, chapterState({ checkpoints: { c1: passed(10), c2: passed(7), c3: passed(5) } }));
    await page.getByRole("button", { name: "Keep going" }).click();
    await page.getByRole("button", { name: "Finish chapter" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chapter 1 complete");
  },
  "the More dialog": async (page) => {
    await openCheckpoint(page, 1);
    await page.getByRole("button", { name: "More" }).click();
  },
  "the How points work dialog": async (page) => {
    await openCheckpoint(page, 1);
    await page.getByRole("button", { name: "How points work" }).click();
  },
  "the Start fresh dialog": async (page) => {
    await seed(page, chapterState());
    await page.getByRole("button", { name: "Start fresh" }).click();
  },
  "the save code dialog, with its message": async (page) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Use a save code" }).click();
    await page.getByLabel("Paste your save code").fill("CUR1.nope.00000000");
    await page.getByRole("button", { name: "Load my progress" }).click();
    await expect(page.getByText("That save code didn't load.", { exact: false })).toBeVisible();
  },
  "the worked solution warning": async (page) => {
    await seed(
      page,
      chapterState({
        checkpoints: { c1: { ...passed(0), passed: false, failedChecks: 3, lastFailedHash: "12345678" } },
      }),
    );
    await page.getByRole("button", { name: "Keep going" }).click();
    await page.getByRole("button", { name: "See the worked solution" }).click();
  },
  "the copy fallback dialog": async (page) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new Error("blocked")) },
      });
    });
    await openCheckpoint(page, 1);
    await page.getByRole("button", { name: "Copy my progress" }).click();
  },
  "the note for blocked storage": async (page) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("blocked", "SecurityError");
        },
      });
    });
    await page.goto("/");
    await expect(page.getByText("This browser can't save your progress.", { exact: false })).toBeVisible();
  },
};

for (const scheme of ["light", "dark"]) {
  test.describe(`axe, ${scheme} mode (R-34)`, () => {
    test.use({ colorScheme: scheme });
    for (const [name, open] of Object.entries(SCREENS)) {
      test(`${name} has no WCAG AA issues`, async ({ page }) => {
        await open(page);
        await expect(page.locator("html")).toHaveAttribute("data-theme", scheme);
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        const issues = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
        expect(issues).toEqual([]);
      });
    }
  });
}

test.describe("200% zoom on a 1366 by 768 screen (R-35)", () => {
  test.use({ viewport: { width: 683, height: 384 } });

  async function expectOneColumnNoSidewaysScroll(page) {
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(widths.scroll).toBeLessThanOrEqual(widths.client);
  }

  test("the start screen", async ({ page }) => {
    await page.goto("/");
    await expectOneColumnNoSidewaysScroll(page);
  });

  test("the DPA wordmark loads on the start screen's white panel", async ({ page }) => {
    await page.goto("/");
    const wordmark = page.getByRole("img", { name: "Digital Pioneers Academy" });
    await expect(wordmark).toBeVisible();
    await expect.poll(() => wordmark.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator(".start-panel")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  });

  test("a lesson and a checkpoint stack into one column", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Start" }).click();
    await expectOneColumnNoSidewaysScroll(page);

    await openCheckpoint(page, 1);
    await editor(page).fill(
      'name = input("Name: ")\nprint("Crew member: " + name + " is signing in to the tech center today, and the line is very long")',
    );
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await page.getByRole("button", { name: "Show a hint (1 of 3)" }).click();
    await expectOneColumnNoSidewaysScroll(page);

    const task = await page.getByRole("region", { name: /Checkpoint 1/ }).boundingBox();
    const work = await page.getByRole("region", { name: "Your code" }).boundingBox();
    const hints = await page.getByRole("region", { name: "Hints" }).boundingBox();
    expect(work.y).toBeGreaterThanOrEqual(task.y + task.height);
    expect(hints.y).toBeGreaterThanOrEqual(work.y + work.height);
    expect(Math.abs(task.x - work.x)).toBeLessThan(2);
  });

  test("the eight-stop step row wraps into a grid with no sideways scrolling (spec 6.1)", async ({ page }) => {
    await openCheckpoint(page, 2);
    const stops = stepRow(page).getByRole("listitem");
    await expect(stops).toHaveCount(8);
    await expectOneColumnNoSidewaysScroll(page);
    const tops = await stops.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBeGreaterThan(1);
  });

  test("the journal and a dialog", async ({ page }) => {
    await seed(page, chapterState({ checkpoints: { c1: passed(10), c2: passed(7), c3: passed(5) } }));
    await page.getByRole("button", { name: "Keep going" }).click();
    await expectOneColumnNoSidewaysScroll(page);
    await page.getByRole("button", { name: "More" }).click();
    await expectOneColumnNoSidewaysScroll(page);
  });
});

test.describe("the checkpoint screen matches mockup A (spec 6.1)", () => {
  test.describe("at 1366 by 768", () => {
    test.use({ viewport: { width: 1366, height: 768 } });

    test("the eight stops fit on one row with no sideways scrolling", async ({ page }) => {
      await openCheckpoint(page, 2);
      const row = stepRow(page);
      const stops = row.getByRole("listitem");
      await expect(stops).toHaveCount(8);
      await expect(stops.filter({ hasText: "Checkpoint 1" })).toContainText("Earned, 10 points");
      const overflow = await row.evaluate((nav) => ({
        row: nav.scrollWidth - nav.clientWidth,
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      expect(overflow).toEqual({ row: 0, page: 0 });
      const tops = await stops.evaluateAll((items) =>
        items.map((item) => Math.round(item.getBoundingClientRect().top)),
      );
      expect(new Set(tops).size).toBe(1);
    });
  });

  async function answerRows(page) {
    return answersBox(page).evaluate((box) => ({
      rows: box.rows,
      resize: getComputedStyle(box).resize,
      hidden: box.scrollHeight - box.clientHeight,
    }));
  }

  test("the Answers box starts at two rows, has no resize grip, and grows so every answer shows", async ({ page }) => {
    await openCheckpoint(page, 2);
    await expect(answersBox(page)).toHaveValue("Jordan\nwiring");
    expect(await answerRows(page)).toEqual({ rows: 2, resize: "none", hidden: 0 });

    await answersBox(page).fill("Ana\nwiring\nlights\nradio\nmap");
    expect(await answerRows(page)).toEqual({ rows: 5, resize: "none", hidden: 0 });

    await answersBox(page).fill("Ana");
    expect((await answerRows(page)).rows).toBe(2);

    // Coming back to the checkpoint sizes the box to the saved answers.
    await answersBox(page).fill("Ana\nwiring\nlights");
    await page.waitForTimeout(700);
    await page.reload();
    await page.getByRole("button", { name: "Keep going" }).click();
    await expect(answersBox(page)).toHaveValue("Ana\nwiring\nlights");
    expect(await answerRows(page)).toEqual({ rows: 3, resize: "none", hidden: 0 });
  });

  test("Reset example puts the Answers box back to its size", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Start" }).click();
    await answersBox(page).fill("one\ntwo\nthree\nfour");
    expect((await answerRows(page)).rows).toBe(4);
    await page.getByRole("button", { name: "Reset example" }).click();
    await expect(answersBox(page)).toHaveValue("");
    expect((await answerRows(page)).rows).toBe(2);
  });

  test("How points work looks like a link but keeps a click area at least 44px tall (spec 6.4)", async ({ page }) => {
    await openCheckpoint(page, 1);
    const link = page.getByRole("button", { name: "How points work" });
    const box = await link.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    // The click area doesn't push the Hints panel taller than one line of text needs.
    const line = await link.evaluate((element) => element.parentElement.getBoundingClientRect().height);
    expect(line).toBeLessThanOrEqual(24);
  });
});

test.describe("theme (R-36)", () => {
  test("follows the system setting", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("the toggle is saved and wins over the system setting", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await openCheckpoint(page, 1);
    await page.getByRole("button", { name: "More" }).click();
    await page.getByRole("button", { name: "Use dark mode" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("button", { name: "Use light mode" })).toBeVisible();
    await page.waitForTimeout(700);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect((await readSaved(page)).theme).toBe("dark");
  });
});
