// INT-06: the progress summary (spec 5.6).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { currentStep, markLessonDone, stepStates } from "../../game/js/engine.js";
import { decodeSaveCode, encodeSaveCode } from "../../game/js/savecode.js";
import { progressSummary } from "../../game/js/summary.js";
import { CHAPTER_1, FINISHED_STATE, OLD_FINISHED_STATE, OLD_IN_PROGRESS_STATE } from "./fixtures.js";

const ui = JSON.parse(readFileSync("game/text/ui.json", "utf8"));
const REAL_CHAPTER_1 = JSON.parse(readFileSync("game/chapters/chapter-1.json", "utf8"));
const DATE = new Date(2027, 0, 12, 10, 30);

describe("progressSummary (R-25)", () => {
  it("gives exactly the text in spec 5.6 for a fixed state and date", () => {
    const text = progressSummary({ chapters: [CHAPTER_1], state: FINISHED_STATE, date: DATE, ui });
    const code = encodeSaveCode(FINISHED_STATE);
    expect(text).toBe(
      [
        "Current progress summary",
        "Copied: 2027-01-12",
        "",
        "Chapter 1: Open the Doors",
        "Lessons: 4 of 4",
        "Checkpoints passed: 3 of 3",
        "  Sign the crew in: Earned, 10 points",
        "  Post the jobs: Earned, 7 points",
        "  Count the power: Reviewed, 0 points",
        "Pioneer Points: 17",
        "",
        "Crew journal",
        "Think about a time today when your code didn't do what you wanted. What did you try first?",
        "> I read the error and added the missing quote.",
        "What did you already know that helped you today?",
        "> I knew that input() gives text, so I used int() on the rooms.",
        "",
        "Save code (paste this into Current to keep going):",
        code,
        "",
      ].join("\n"),
    );
  });
});

describe("partial progress (R-23, R-32)", () => {
  const partial = {
    format: 1,
    chapters: {
      ch1: {
        lessonsDone: ["l1", "l2", "l4"],
        editors: {},
        checkpoints: {
          c1: {
            failedChecks: 0,
            lastFailedHash: null,
            hintsOpened: 0,
            solutionViewed: false,
            passed: true,
            points: 10,
          },
          c2: {
            failedChecks: 2,
            lastFailedHash: "12345678",
            hintsOpened: 1,
            solutionViewed: false,
            passed: false,
            points: 0,
          },
        },
        journal: { j1: "", j2: "Line one\nLine two" },
      },
    },
  };
  const text = progressSummary({ chapters: [CHAPTER_1], state: partial, date: DATE, ui });

  it("shows Earned lines, and Open or Locked for the rest", () => {
    expect(text).toContain(
      "Checkpoints passed: 1 of 3\n  Sign the crew in: Earned, 10 points\n  Post the jobs: Open\n  Count the power: Locked\nPioneer Points: 10",
    );
  });

  it("shows blank journal entries as left blank, and keeps every line of an entry", () => {
    expect(text).toContain("What did you try first?\n> (left blank)\n");
    expect(text).toContain("> Line one\n> Line two\n");
  });

  it("has no name anywhere", () => {
    expect(text).not.toMatch(/^\s*name\b/im);
  });

  it("starts a device with no progress at zero", () => {
    const empty = progressSummary({ chapters: [CHAPTER_1], state: { format: 1, chapters: {} }, date: DATE, ui });
    expect(empty).toContain("Lessons: 0 of 4\nCheckpoints passed: 0 of 3");
    expect(empty).toContain("Pioneer Points: 0");
  });
});

describe("progress from the three-lesson Chapter 1, against today's Chapter 1 (R-45)", () => {
  const states = (chapterState) =>
    Object.fromEntries(stepStates(REAL_CHAPTER_1, chapterState).map((step) => [step.id, step.state]));

  it("in progress: keeps its points and journal text, and the new lesson waits before Checkpoint 2", () => {
    const text = progressSummary({ chapters: [REAL_CHAPTER_1], state: OLD_IN_PROGRESS_STATE, date: DATE, ui });
    expect(text).toContain(
      "Lessons: 3 of 4\nCheckpoints passed: 1 of 3\n  Sign the crew in: Earned, 10 points\n" +
        "  Post the jobs: Locked\n  Count the power: Locked\nPioneer Points: 10",
    );
    expect(text).toContain("What did you try first?\n> I read the error and added the missing quote.\n");
    const ch1 = OLD_IN_PROGRESS_STATE.chapters.ch1;
    expect(states(ch1)).toEqual({
      l1: "done",
      l2: "done",
      c1: "earned",
      l4: "open",
      c2: "locked",
      l3: "done",
      c3: "locked",
      journal: "locked",
    });
    expect(currentStep(REAL_CHAPTER_1, ch1)).toBe("l4");
    expect(states(markLessonDone(ch1, "l4")).c2).toBe("open");
  });

  it("finished: keeps all three checkpoints, its points, and its journal text", () => {
    const text = progressSummary({ chapters: [REAL_CHAPTER_1], state: OLD_FINISHED_STATE, date: DATE, ui });
    expect(text).toContain(
      "Lessons: 3 of 4\nCheckpoints passed: 3 of 3\n  Sign the crew in: Earned, 10 points\n" +
        "  Post the jobs: Earned, 7 points\n  Count the power: Reviewed, 0 points\nPioneer Points: 17",
    );
    expect(text).toContain("> I read the error and added the missing quote.\n");
    expect(text).toContain("> I knew that input() gives text, so I used int() on the rooms.\n");
  });

  it("finished: the journal stays Locked until the new lesson is done (plan risk 1)", () => {
    const ch1 = OLD_FINISHED_STATE.chapters.ch1;
    expect(states(ch1)).toMatchObject({ c1: "earned", c2: "earned", c3: "reviewed", l4: "open", journal: "locked" });
    expect(currentStep(REAL_CHAPTER_1, ch1)).toBe("l4");
    const done = markLessonDone(ch1, "l4");
    expect(states(done).journal).toBe("open");
    expect(currentStep(REAL_CHAPTER_1, done)).toBe("journal");
  });
});

describe("the save code inside the summary (R-26)", () => {
  it("decodes back to the same state", () => {
    const text = progressSummary({ chapters: [CHAPTER_1], state: FINISHED_STATE, date: DATE, ui });
    const code = text.split("\n").find((line) => line.startsWith("CUR1."));
    const withoutTheme = { ...FINISHED_STATE };
    delete withoutTheme.theme;
    expect(decodeSaveCode(code).state).toEqual(withoutTheme);
  });
});
