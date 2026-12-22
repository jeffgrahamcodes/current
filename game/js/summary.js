// The progress summary that Copy my progress gives (spec 5.6). A pure function.
// It has no name in it: scholars paste it from their own school account.
import { newChapterState, stepStates } from "./engine.js";
import { totalPoints } from "./progress.js";
import { encodeSaveCode } from "./savecode.js";
import { fill } from "./text.js";

const STATUS_KEYS = {
  open: "status.open",
  locked: "status.locked",
  earned: "status.earned",
  reviewed: "status.reviewed",
};

function isoDate(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function progressSummary({ chapters, state, date, ui }) {
  const text = (key, values) => fill(ui[key], values);
  const lines = [text("summary.title"), text("summary.copied", { date: isoDate(date) })];

  const started = chapters.filter((chapter) => state.chapters?.[chapter.id]);
  const shown = started.length ? started : chapters.slice(0, 1);

  for (const chapter of shown) {
    const chapterState = state.chapters?.[chapter.id] ?? newChapterState();
    const lessons = chapter.steps.filter((step) => step.kind === "lesson");
    const checkpoints = chapter.steps.filter((step) => step.kind === "checkpoint");
    const states = new Map(stepStates(chapter, chapterState).map((step) => [step.id, step.state]));
    const passed = checkpoints.filter((cp) => ["earned", "reviewed"].includes(states.get(cp.id)));

    lines.push(
      "",
      text("summary.chapter", { number: chapter.number, title: chapter.title }),
      text("summary.lessons", {
        done: lessons.filter((lesson) => chapterState.lessonsDone.includes(lesson.id)).length,
        total: lessons.length,
      }),
      text("summary.checkpoints", { passed: passed.length, total: checkpoints.length }),
    );
    for (const cp of checkpoints) {
      const status = ui[STATUS_KEYS[states.get(cp.id)]];
      if (passed.includes(cp)) {
        lines.push(
          text("summary.checkpoint_points", {
            title: cp.title,
            status,
            points: chapterState.checkpoints[cp.id].points,
          }),
        );
      } else {
        lines.push(text("summary.checkpoint", { title: cp.title, status }));
      }
    }
    lines.push(text("summary.points", { points: totalPoints(chapterState) }));

    if (chapter.journal?.length) {
      lines.push("", text("summary.journal"));
      for (const entry of chapter.journal) {
        lines.push(entry.prompt);
        const answer = (chapterState.journal?.[entry.id] ?? "").trim();
        if (!answer) lines.push(`> ${text("summary.blank")}`);
        else for (const line of answer.split(/\r?\n/)) lines.push(`> ${line}`.trimEnd());
      }
    }
  }

  lines.push("", text("summary.save_code"), encodeSaveCode(state), "");
  return lines.join("\n");
}
