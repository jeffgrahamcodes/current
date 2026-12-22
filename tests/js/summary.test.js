// INT-06: the progress summary (spec 5.6).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeSaveCode, encodeSaveCode } from "../../game/js/savecode.js";
import { progressSummary } from "../../game/js/summary.js";
import { CHAPTER_1, FINISHED_STATE } from "./fixtures.js";

const ui = JSON.parse(readFileSync("game/text/ui.json", "utf8"));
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
        "Lessons: 3 of 3",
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
        lessonsDone: ["l1", "l2", "l3"],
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
    expect(empty).toContain("Lessons: 0 of 3\nCheckpoints passed: 0 of 3");
    expect(empty).toContain("Pioneer Points: 0");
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
