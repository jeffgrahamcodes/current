// The chapter engine: step states and unlocking (R-09, R-15, R-23).
// Step order in the chapter file decides what opens when (spec 5.1).
import { checkpointStatus } from "./progress.js";

// Reads chapters/index.json, then each chapter file it lists, in order.
// getJson takes a path relative to the game folder, such as "chapters/index.json".
export async function loadChapters(getJson) {
  const index = await getJson("chapters/index.json");
  return Promise.all(index.chapters.map((name) => getJson(`chapters/${name}`)));
}

export function newChapterState() {
  return { lessonsDone: [], editors: {}, checkpoints: {}, journal: {} };
}

// A lesson is done when the scholar moves past its end with Next.
export function markLessonDone(chapterState, lessonId) {
  if (chapterState.lessonsDone.includes(lessonId)) return chapterState;
  return { ...chapterState, lessonsDone: [...chapterState.lessonsDone, lessonId] };
}

// Every step in order, then the journal, each with its state:
// lessons are "open" or "done"; checkpoints "locked", "open", "earned", or "reviewed";
// the journal "locked" or "open".
export function stepStates(chapter, chapterState) {
  const done = new Set(chapterState.lessonsDone);
  const out = [];
  let everythingBeforeIsDone = true;
  for (const step of chapter.steps) {
    if (step.kind === "lesson") {
      const state = done.has(step.id) ? "done" : "open";
      out.push({ id: step.id, kind: "lesson", state });
      if (state !== "done") everythingBeforeIsDone = false;
    } else {
      const record = chapterState.checkpoints[step.id];
      let state = checkpointStatus(record);
      if (state === "open" && !everythingBeforeIsDone) state = "locked";
      out.push({ id: step.id, kind: "checkpoint", state });
      if (state !== "earned" && state !== "reviewed") everythingBeforeIsDone = false;
    }
  }
  out.push({ id: "journal", kind: "journal", state: everythingBeforeIsDone ? "open" : "locked" });
  return out;
}

export function isUnlocked(chapter, chapterState, stepId) {
  return stepStates(chapter, chapterState).find((step) => step.id === stepId)?.state !== "locked";
}

// Where Keep going lands: the first lesson not done or checkpoint not passed, else the journal.
export function currentStep(chapter, chapterState) {
  const next = stepStates(chapter, chapterState).find((step) => step.state === "open");
  return next ? next.id : "journal";
}
