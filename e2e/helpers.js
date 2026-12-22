// Ways to reach parts of the game, shared by the end-to-end tests.
// Tests find controls by role and label, the way a scholar does.
import { expect } from "./fixtures.js";

export const STORAGE_KEY = "current.v1";

export function record(extra = {}) {
  return {
    failedChecks: 0,
    lastFailedHash: null,
    hintsOpened: 0,
    solutionViewed: false,
    passed: false,
    points: 0,
    ...extra,
  };
}

export function passed(points = 10, extra = {}) {
  return record({ passed: true, points, ...extra });
}

// Every lesson done. The joining text lesson, third in place, has the id l4 (spec 5.1).
export const ALL_LESSONS = ["l1", "l2", "l4", "l3"];

export function chapterState(extra = {}) {
  return { lessonsDone: ALL_LESSONS, editors: {}, checkpoints: {}, journal: {}, ...extra };
}

// Puts saved progress on the device, as if a scholar had played before.
export async function seed(page, chapter, theme = "system") {
  await page.goto("/");
  await page.evaluate(
    ([key, state]) => window.localStorage.setItem(key, JSON.stringify(state)),
    [STORAGE_KEY, { format: 1, theme, chapters: { ch1: chapter } }],
  );
  await page.reload();
}

export async function readSaved(page) {
  return page.evaluate((key) => JSON.parse(window.localStorage.getItem(key)), STORAGE_KEY);
}

export async function waitForPython(page) {
  await expect(page.locator("html")).toHaveAttribute("data-python", "ready", { timeout: 60_000 });
}

// Opens checkpoint n with every lesson done and the checkpoints before it passed.
export async function openCheckpoint(page, n = 1) {
  const checkpoints = {};
  for (let i = 1; i < n; i++) checkpoints[`c${i}`] = passed(10);
  await seed(page, chapterState({ checkpoints }));
  await page.getByRole("button", { name: "Keep going" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(`Checkpoint ${n}:`);
  await waitForPython(page);
}

export function editor(page) {
  return page.getByLabel("main.py");
}

export function answersBox(page) {
  return page.getByLabel("Answers, one per line");
}

export function outputPanel(page) {
  return page.getByRole("log", { name: "Output" });
}

export function keeperBox(page) {
  return page.getByRole("region", { name: "Keeper" });
}

export function resultBox(page) {
  return page.getByRole("region", { name: "Check result" });
}

export function stepRow(page) {
  return page.getByRole("navigation", { name: /steps/ });
}

export function pointsChip(page) {
  return page.getByText(/^Pioneer Points \d+$/);
}

export async function writeCode(page, lines) {
  await editor(page).fill(lines.join("\n"));
}

export async function check(page) {
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByRole("button", { name: "Check", exact: true })).toBeEnabled();
}

// Times, inside the page, from the next click to the moment the given text appears.
// Playwright's own polling would add up to a second to a time measured from the test.
export async function startStopwatch(page, text) {
  await page.evaluate((wanted) => {
    const watch = { clicked: null, shown: null };
    globalThis.__stopwatch = watch;
    document.addEventListener(
      "click",
      () => {
        watch.clicked ??= performance.now();
      },
      { capture: true, once: true },
    );
    new MutationObserver((records, observer) => {
      if (watch.clicked != null && document.body.textContent.includes(wanted)) {
        watch.shown = performance.now();
        observer.disconnect();
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  }, text);
}

export async function readStopwatch(page) {
  return page.evaluate(() => globalThis.__stopwatch.shown - globalThis.__stopwatch.clicked);
}

// Each checkpoint's story lines, from the chapter file (R-42).
export const STORY = {
  c1: "The crew is waiting at the front door of the tech center.",
  c2: "The center is dark, and there is a lot to fix.",
  c3: "The crew found a box of batteries for the room lights.",
};
export const STORY_PASSED = {
  c1: "Everyone is signed in. The front door unlocks, and the crew steps inside with flashlights.",
  c2: "The job list is up on the laptop screen.",
  c3: "The lights come on, room by room.",
};

export const C1_STARTER = [
  "# Ask for the name and save it.",
  'name = input("Name: ")',
  "# Print the crew member line.",
  "",
  "# Print the status line.",
  "",
].join("\n");

export const SOLUTIONS = {
  c1: ['name = input("Name: ")', 'print("Crew member:", name)', 'print("Status: ready")'],
  c2: ['name = input("Name: ")', 'job = input("Job: ")', 'print(name + " is on " + job + ".")'],
  c3: [
    'rooms = int(input("How many rooms? "))',
    'per_room = int(input("Lights in each room? "))',
    "lights = rooms * per_room",
    'print("Lights to check:", lights)',
    'print("Batteries needed:", lights * 2)',
  ],
};
