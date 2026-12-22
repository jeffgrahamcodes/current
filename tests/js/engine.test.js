// The chapter engine: step states and unlocking (R-09, R-15, R-23).
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { currentStep, loadChapters, markLessonDone, newChapterState, stepStates } from "../../game/js/engine.js";
import { newRecord } from "../../game/js/progress.js";

const CHAPTER = {
  id: "ch1",
  steps: [
    { id: "l1", kind: "lesson" },
    { id: "l2", kind: "lesson" },
    { id: "l3", kind: "lesson" },
    { id: "c1", kind: "checkpoint" },
    { id: "c2", kind: "checkpoint" },
    { id: "c3", kind: "checkpoint" },
  ],
  journal: [{ id: "j1" }, { id: "j2" }],
};

const states = (state) => Object.fromEntries(stepStates(CHAPTER, state).map((step) => [step.id, step.state]));
const passed = (extra = {}) => ({ ...newRecord(), passed: true, points: 10, ...extra });

describe("unlocking (R-09)", () => {
  it("lists every step, then the journal", () => {
    expect(stepStates(CHAPTER, newChapterState()).map((s) => [s.id, s.kind])).toEqual([
      ["l1", "lesson"],
      ["l2", "lesson"],
      ["l3", "lesson"],
      ["c1", "checkpoint"],
      ["c2", "checkpoint"],
      ["c3", "checkpoint"],
      ["journal", "journal"],
    ]);
  });

  it("the first time through, a checkpoint stays Locked until every lesson before it is done", () => {
    let state = newChapterState();
    expect(states(state).c1).toBe("locked");
    state = markLessonDone(state, "l1");
    state = markLessonDone(state, "l2");
    expect(states(state).c1).toBe("locked");
    state = markLessonDone(state, "l3");
    expect(states(state).c1).toBe("open");
  });

  it("a lesson is done once marked, and marking it again changes nothing", () => {
    const once = markLessonDone(newChapterState(), "l1");
    expect(states(once).l1).toBe("done");
    expect(states(once).l2).toBe("open");
    expect(markLessonDone(once, "l1")).toBe(once);
  });

  it("once every lesson is done, lessons can be skipped", () => {
    let state = newChapterState();
    for (const id of ["l1", "l2", "l3"]) state = markLessonDone(state, id);
    expect(states(state).c1).toBe("open");
    expect(currentStep(CHAPTER, state)).toBe("c1");
  });

  it("the first visit starts at the first lesson", () => {
    expect(currentStep(CHAPTER, newChapterState())).toBe("l1");
    expect(currentStep(CHAPTER, markLessonDone(newChapterState(), "l1"))).toBe("l2");
  });
});

describe("checkpoints open in order (R-15)", () => {
  const lessonsDone = ["l1", "l2", "l3"];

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
    const lessonsDone = ["l1", "l2", "l3"];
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
    expect(chapters[0].steps.map((s) => s.id)).toEqual(["l1", "l2", "l3", "c1", "c2", "c3"]);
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
