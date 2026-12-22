// INT-05: points, hints, the worked solution, and Check counting (spec 5.3).
import { describe, expect, it } from "vitest";
import {
  afterCheck,
  afterTry,
  checkpointStatus,
  codeHash,
  hintsOpen,
  isRepeat,
  newRecord,
  openHint,
  pointsFor,
  solutionOpen,
  totalPoints,
  viewSolution,
} from "../../game/js/progress.js";

// Each Check in these paths uses a different program unless it says otherwise.
let version = 0;
const changed = () => `print("try ${++version}")`;
const fail = (cp, code = changed()) => afterCheck(cp, false, code);
const pass = (cp, code = changed()) => afterCheck(cp, true, code);

describe("the nine paths in spec 5.3 (R-21)", () => {
  it("passes on the first Check: 10", () => {
    const cp = pass(newRecord());
    expect(cp.points).toBe(10);
    expect(checkpointStatus(cp)).toBe("earned");
  });

  it("1 Check not passed, no hints, then passes: 7", () => {
    expect(pass(fail(newRecord())).points).toBe(7);
  });

  it("2 Checks not passed, 1 hint, then passes: 5", () => {
    let cp = fail(fail(newRecord()));
    cp = openHint(cp);
    expect(pass(cp).points).toBe(5);
  });

  it("3 Checks not passed, solution viewed, then passes: 0, Reviewed", () => {
    let cp = fail(fail(fail(newRecord())));
    cp = viewSolution(cp);
    cp = pass(cp);
    expect(cp.points).toBe(0);
    expect(checkpointStatus(cp)).toBe("reviewed");
  });

  it("3 Checks not passed, no hints, solution not viewed, then passes: 7", () => {
    expect(pass(fail(fail(fail(newRecord())))).points).toBe(7);
  });

  it("tries 20 times, then passes on the first Check: 10", () => {
    let cp = newRecord();
    for (let i = 0; i < 20; i++) cp = afterTry(cp);
    expect(pass(cp).points).toBe(10);
  });

  it("passes, then Checks 5 more times: 10 in total", () => {
    let cp = pass(newRecord());
    for (let i = 0; i < 5; i++) cp = afterCheck(cp, i % 2 === 0, changed());
    expect(cp.points).toBe(10);
    expect(totalPoints({ checkpoints: { c1: cp } })).toBe(10);
  });

  it("Checks the same code 4 times without passing, then fixes it and passes: 7", () => {
    let cp = newRecord();
    for (let i = 0; i < 4; i++) cp = fail(cp, 'print("same")');
    expect(cp.failedChecks).toBe(1);
    expect(solutionOpen(cp)).toBe(false);
    expect(pass(cp).points).toBe(7);
  });

  it("passes, restores a save code, Checks again: unchanged", () => {
    const passed = pass(fail(newRecord()));
    const restored = JSON.parse(JSON.stringify(passed));
    expect(afterCheck(restored, false, changed())).toEqual(passed);
    expect(afterCheck(restored, true, changed())).toEqual(passed);
  });
});

describe("hints and the worked solution (R-19, R-20)", () => {
  it("the hint button opens at 1 Check that didn't pass", () => {
    const cp = newRecord();
    expect(hintsOpen(cp)).toBe(false);
    expect(hintsOpen(fail(cp))).toBe(true);
  });

  it("no hint opens before a Check that didn't pass", () => {
    expect(openHint(newRecord()).hintsOpened).toBe(0);
  });

  it("each click opens one more hint, up to 3", () => {
    let cp = fail(newRecord());
    cp = openHint(cp);
    expect(cp.hintsOpened).toBe(1);
    cp = openHint(openHint(openHint(cp)));
    expect(cp.hintsOpened).toBe(3);
  });

  it("the solution opens at 3 Checks that didn't pass", () => {
    let cp = fail(fail(newRecord()));
    expect(solutionOpen(cp)).toBe(false);
    expect(viewSolution(cp).solutionViewed).toBe(false);
    cp = fail(cp);
    expect(solutionOpen(cp)).toBe(true);
  });

  it("viewing the solution leaves the checkpoint Open, and the next passing Check makes it Reviewed with 0 points", () => {
    let cp = viewSolution(fail(fail(fail(newRecord()))));
    expect(cp.solutionViewed).toBe(true);
    expect(cp.passed).toBe(false);
    expect(checkpointStatus(cp)).toBe("open");
    cp = fail(cp);
    expect(checkpointStatus(cp)).toBe("open");
    cp = pass(cp);
    expect(checkpointStatus(cp)).toBe("reviewed");
    expect(cp.points).toBe(0);
  });
});

describe("Try never counts (R-10)", () => {
  it("afterTry never changes the record", () => {
    for (const cp of [newRecord(), fail(newRecord()), pass(newRecord()), viewSolution(fail(fail(fail(newRecord()))))]) {
      expect(afterTry(cp)).toBe(cp);
    }
  });
});

describe("repeat Checks (R-41)", () => {
  it("checking the same code again doesn't count", () => {
    const cp = fail(newRecord(), "name = input()\nprint(name)");
    expect(isRepeat(cp, "name = input()\nprint(name)")).toBe(true);
    expect(fail(cp, "name = input()\nprint(name)")).toBe(cp);
  });

  it("spaces at the end of a line and blank lines don't count as changes", () => {
    const cp = fail(newRecord(), "name = input()\nprint(name)");
    const same = "\nname = input()   \n\n   \nprint(name)\t\n\n";
    expect(isRepeat(cp, same)).toBe(true);
    expect(fail(cp, same).failedChecks).toBe(1);
    expect(codeHash(same)).toBe(codeHash("name = input()\nprint(name)"));
  });

  it("a real change does count", () => {
    const cp = fail(newRecord(), "name = input()\nprint(name)");
    for (const edit of [
      "name = input()\nprint( name)",
      "Name = input()\nprint(Name)",
      "  name = input()\nprint(name)",
    ]) {
      expect(isRepeat(cp, edit)).toBe(false);
      expect(fail(cp, edit).failedChecks).toBe(2);
    }
  });

  it("a Check that matches an older failed Check, not the last one, counts", () => {
    let cp = fail(newRecord(), "a");
    cp = fail(cp, "b");
    cp = fail(cp, "a");
    expect(cp.failedChecks).toBe(3);
  });
});

describe("a passed checkpoint never changes again (R-21)", () => {
  it("not after hints, the solution, or more Checks", () => {
    const cp = pass(fail(newRecord()));
    expect(openHint(cp)).toBe(cp);
    expect(viewSolution(cp)).toBe(cp);
    expect(afterCheck(cp, false, changed())).toBe(cp);
    expect(afterCheck(cp, true, changed())).toBe(cp);
  });

  it("points come from the record at the moment it passed", () => {
    expect(pointsFor({ ...newRecord(), failedChecks: 0 })).toBe(10);
    expect(pointsFor({ ...newRecord(), failedChecks: 2, hintsOpened: 0 })).toBe(7);
    expect(pointsFor({ ...newRecord(), failedChecks: 2, hintsOpened: 2 })).toBe(5);
    expect(pointsFor({ ...newRecord(), failedChecks: 3, solutionViewed: true })).toBe(0);
  });
});

describe("totalPoints", () => {
  it("adds the points of passed checkpoints only", () => {
    const state = {
      checkpoints: {
        c1: { ...newRecord(), passed: true, points: 10 },
        c2: { ...newRecord(), passed: true, points: 7, solutionViewed: false },
        c3: { ...newRecord(), passed: false, points: 0 },
      },
    };
    expect(totalPoints(state)).toBe(17);
    expect(totalPoints(undefined)).toBe(0);
  });
});
