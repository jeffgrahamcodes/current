// Points, hints, the worked solution, and Check counting (spec 5.3). Pure functions:
// each takes a checkpoint record and returns a record, never changing the one it got.
import { fnv1a } from "./hash.js";

export const HINT_COUNT = 3;
export const SOLUTION_AFTER = 3;

export function newRecord() {
  return { failedChecks: 0, lastFailedHash: null, hintsOpened: 0, solutionViewed: false, passed: false, points: 0 };
}

// Spaces at the end of a line and blank lines don't count as changes (R-41).
export function normalizeCode(code) {
  return code
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t]+$/, ""))
    .filter((line) => line !== "")
    .join("\n");
}

export function codeHash(code) {
  return fnv1a(normalizeCode(code));
}

const isComment = (line) => /^[ \t]*#/.test(line);

// A Check on code with nothing but comments, spaces, and blank lines, or on the starter
// nobody has changed, is free: the page doesn't run it, and the record stays as it was (R-41).
export function isFree(code, starter = "") {
  const lines = normalizeCode(code);
  if (lines.split("\n").every((line) => line === "" || isComment(line))) return true;
  return lines === normalizeCode(starter);
}

export function pointsFor(cp) {
  if (cp.solutionViewed) return 0;
  if (cp.failedChecks === 0) return 10;
  return 5 + (cp.hintsOpened === 0 ? 2 : 0);
}

export function hintsOpen(cp) {
  return cp.failedChecks >= 1;
}

export function solutionOpen(cp) {
  return cp.failedChecks >= SOLUTION_AFTER;
}

// Try is free practice (R-10).
export function afterTry(cp) {
  return cp;
}

// True when a Check on this code wouldn't count, since it matches the last Check that didn't pass.
export function isRepeat(cp, code) {
  return !cp.passed && cp.lastFailedHash !== null && cp.lastFailedHash === codeHash(code);
}

export function afterCheck(cp, passed, code) {
  if (cp.passed) return cp;
  if (passed) return { ...cp, passed: true, points: pointsFor(cp) };
  const hash = codeHash(code);
  if (hash === cp.lastFailedHash) return cp;
  return { ...cp, failedChecks: cp.failedChecks + 1, lastFailedHash: hash };
}

export function openHint(cp, total = HINT_COUNT) {
  if (cp.passed || !hintsOpen(cp) || cp.hintsOpened >= total) return cp;
  return { ...cp, hintsOpened: cp.hintsOpened + 1 };
}

// Viewing is recorded, and the checkpoint stays Open until a passing Check (R-20).
export function viewSolution(cp) {
  if (cp.passed || !solutionOpen(cp) || cp.solutionViewed) return cp;
  return { ...cp, solutionViewed: true };
}

// "open", "earned", or "reviewed". Whether it is "locked" depends on the chapter (engine.js).
export function checkpointStatus(cp) {
  if (!cp?.passed) return "open";
  return cp.solutionViewed ? "reviewed" : "earned";
}

export function totalPoints(chapterState) {
  return Object.values(chapterState?.checkpoints ?? {}).reduce((sum, cp) => sum + (cp.passed ? cp.points : 0), 0);
}
