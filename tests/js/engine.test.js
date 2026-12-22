// The chapter engine: step states and unlocking (R-09, R-15, R-23).
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { currentStep, loadChapters, markLessonDone, newChapterState, stepStates } from "../../game/js/engine.js";
import { newRecord } from "../../game/js/progress.js";

// Chapter 1's real file. Lessons and checkpoints take turns, and the joining text lesson,
// third in place, keeps the id l4 (spec 5.1).
const CHAPTER = JSON.parse(readFileSync("game/chapters/chapter-1.json", "utf8"));
const ALL_LESSONS = ["l1", "l2", "l4", "l3"];

const states = (state) => Object.fromEntries(stepStates(CHAPTER, state).map((step) => [step.id, step.state]));
const passed = (extra = {}) => ({ ...newRecord(), passed: true, points: 10, ...extra });

describe("unlocking (R-09)", () => {
  it("lists every step in chapter order, then the journal", () => {
    expect(stepStates(CHAPTER, newChapterState()).map((s) => [s.id, s.kind])).toEqual([
      ["l1", "lesson"],
      ["l2", "lesson"],
      ["c1", "checkpoint"],
      ["l4", "lesson"],
      ["c2", "checkpoint"],
      ["l3", "lesson"],
      ["c3", "checkpoint"],
      ["journal", "journal"],
    ]);
  });

  it("the first time through, Checkpoint 1 opens after the first two lessons", () => {
    let state = newChapterState();
    expect(states(state).c1).toBe("locked");
    state = markLessonDone(state, "l1");
    expect(states(state).c1).toBe("locked");
    state = markLessonDone(state, "l2");
    expect(states(state).c1).toBe("open");
    expect(currentStep(CHAPTER, state)).toBe("c1");
  });

  it("Checkpoint 2 stays Locked until Lesson 3 (l4) is done, even with Checkpoint 1 passed", () => {
    let state = { ...newChapterState(), lessonsDone: ["l1", "l2"], checkpoints: { c1: passed() } };
    expect(states(state)).toMatchObject({ c1: "earned", l4: "open", c2: "locked" });
    state = markLessonDone(state, "l4");
    expect(states(state).c2).toBe("open");
  });

  it("Keep going after Checkpoint 1 lands on Lesson 3 (l4)", () => {
    const state = { ...newChapterState(), lessonsDone: ["l1", "l2"], checkpoints: { c1: passed() } };
    expect(currentStep(CHAPTER, state)).toBe("l4");
  });

  it("Checkpoint 3 waits for Lesson 4 (l3), the numbers lesson", () => {
    const state = {
      ...newChapterState(),
      lessonsDone: ["l1", "l2", "l4"],
      checkpoints: { c1: passed(), c2: passed() },
    };
    expect(states(state)).toMatchObject({ l3: "open", c3: "locked" });
    expect(currentStep(CHAPTER, state)).toBe("l3");
    expect(states(markLessonDone(state, "l3")).c3).toBe("open");
  });

  it("a lesson is done once marked, and marking it again changes nothing", () => {
    const once = markLessonDone(newChapterState(), "l1");
    expect(states(once).l1).toBe("done");
    expect(states(once).l2).toBe("open");
    expect(markLessonDone(once, "l1")).toBe(once);
  });

  it("once every lesson is done, lessons can be skipped", () => {
    let state = newChapterState();
    for (const id of ALL_LESSONS) state = markLessonDone(state, id);
    expect(states(state).c1).toBe("open");
    expect(currentStep(CHAPTER, state)).toBe("c1");
  });

  it("the first visit starts at the first lesson", () => {
    expect(currentStep(CHAPTER, newChapterState())).toBe("l1");
    expect(currentStep(CHAPTER, markLessonDone(newChapterState(), "l1"))).toBe("l2");
  });
});

describe("checkpoints open in order (R-15)", () => {
  const lessonsDone = ALL_LESSONS;

  it("opens the next checkpoint after one is Earned", () => {
    const state = { ...newChapterState(), lessonsDone, checkpoints: { c1: passed() } };
    expect(states(state)).toMatchObject({ c1: "earned", c2: "open", c3: "locked", journal: "locked" });
    expect(currentStep(CHAPTER, state)).toBe("c2");
  });

  it("opens the next checkpoint after one is Reviewed", () => {
    const state = {
      ...newChapterState(),
      lessonsDone,
      checkpoints: { c1: passed({ solutionViewed: true, points: 0 }) },
    };
    expect(states(state)).toMatchObject({ c1: "reviewed", c2: "open" });
  });

  it("an attempt that hasn't passed keeps the next one Locked", () => {
    const state = { ...newChapterState(), lessonsDone, checkpoints: { c1: { ...newRecord(), failedChecks: 2 } } };
    expect(states(state)).toMatchObject({ c1: "open", c2: "locked" });
  });
});

describe("the crew journal (R-23)", () => {
  it("opens after the last checkpoint", () => {
    const lessonsDone = ALL_LESSONS;
    let state = { ...newChapterState(), lessonsDone, checkpoints: { c1: passed(), c2: passed() } };
    expect(states(state).journal).toBe("locked");
    state = { ...state, checkpoints: { ...state.checkpoints, c3: passed() } };
    expect(states(state).journal).toBe("open");
    expect(currentStep(CHAPTER, state)).toBe("journal");
  });
});

describe("loading chapters (intent: chapters are data)", () => {
  const fromFolder = (folder) => async (relative) => JSON.parse(readFileSync(path.join(folder, relative), "utf8"));

  it("loads every chapter in chapters/index.json, in order", async () => {
    const chapters = await loadChapters(fromFolder("game"));
    expect(chapters.map((c) => c.id)).toEqual(["ch1"]);
    expect(chapters[0].steps.map((s) => s.id)).toEqual(["l1", "l2", "c1", "l4", "c2", "l3", "c3"]);
  });

  it("loads a second, test-only chapter by adding one line to the index, with no code change", async () => {
    const folder = mkdtempSync(path.join(tmpdir(), "current-chapters-"));
    try {
      cpSync("game/chapters", path.join(folder, "chapters"), { recursive: true });
      const indexPath = path.join(folder, "chapters", "index.json");
      const index = JSON.parse(readFileSync(indexPath, "utf8"));
      index.chapters.push("chapter-test.json");
      writeFileSync(indexPath, JSON.stringify(index));
      writeFileSync(
        path.join(folder, "chapters", "chapter-test.json"),
        JSON.stringify({
          id: "test",
          number: 2,
          title: "Test chapter",
          unit: "Unit 5",
          intro: ["A test."],
          steps: [
            {
              id: "t1",
              kind: "lesson",
              title: "One",
              body: ["x"],
              example: { code: ["print(1)"], answers: [] },
              try_this: "x",
            },
            { id: "t2", kind: "checkpoint", title: "Two", task: ["x"], starter: { code: [], answers: [] }, sets: [] },
          ],
          journal: [],
          outro: ["Done."],
        }),
      );
      const chapters = await loadChapters(fromFolder(folder));
      expect(chapters.map((c) => c.id)).toEqual(["ch1", "test"]);
      const test = chapters[1];
      expect(stepStates(test, newChapterState()).map((s) => s.state)).toEqual(["open", "locked", "locked"]);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
