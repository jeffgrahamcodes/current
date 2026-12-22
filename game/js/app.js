// Screens, events, dialogs, the clipboard fallback, and the theme toggle.
// Every word scholars read comes from text/ui.json, text/keeper.json, or a chapter file (R-37).
import { h, inline } from "./dom.js";
import { createEditor } from "./editor.js";
import { currentStep, loadChapters, markLessonDone, newChapterState, stepStates } from "./engine.js";
import { keeperAfterCheck, keeperMessage } from "./keeper.js";
import {
  afterCheck,
  hintsOpen,
  isFree,
  isRepeat,
  newRecord,
  openHint,
  solutionOpen,
  totalPoints,
  viewSolution,
} from "./progress.js";
import { createRunner } from "./runner.js";
import { decodeSaveCode, isValidState } from "./savecode.js";
import { createStore } from "./storage.js";
import { progressSummary } from "./summary.js";
import { fill } from "./text.js";

const root = document.documentElement;
const app = document.getElementById("app");

let ui = null;
let keeper = null;
let chapters = [];

// ---------------------------------------------------------------- Python
// Python starts loading in a worker the moment the page opens (R-01).

let runButtons = [];
let pending = null;

const runner = createRunner({
  workerUrl: new URL("../worker/python-worker.js", import.meta.url),
  onState: (pythonState) => {
    root.dataset.python = pythonState;
    updateRunButtons();
  },
});

const PYTHON_KEYS = { loading: "python.loading", restarting: "python.restarting", broken: "python.broken" };

function updateRunButtons() {
  if (!ui) return;
  const pythonState = root.dataset.python;
  for (const { button, key, action } of runButtons) {
    let label = t(key);
    if (PYTHON_KEYS[pythonState]) label = t(PYTHON_KEYS[pythonState]);
    else if (pending === action) label = t("python.running");
    button.textContent = label;
    button.setAttribute("aria-disabled", pythonState === "ready" && !pending ? "false" : "true");
  }
}

// ---------------------------------------------------------------- Saved state

let storageBlocked = false;
const store = createStore({
  onBlocked: () => {
    storageBlocked = true;
    showStorageNote();
  },
});

const emptyState = () => ({ format: 1, theme: "system", chapters: {} });
let state = (() => {
  const saved = store.load();
  return isValidState(saved) ? saved : emptyState();
})();

addEventListener("pagehide", () => store.flush());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") store.flush();
});

function chapterState(chapter) {
  return state.chapters[chapter.id] ?? newChapterState();
}

// Goes up each time Start fresh or a save code replaces the saved state. A Check that
// started before then belongs to the old state, so its result is dropped.
let stateVersion = 0;

function setChapterState(chapter, next) {
  state = { ...state, chapters: { ...state.chapters, [chapter.id]: next } };
  store.save(state);
}

function recordFor(chapter, stepId) {
  return chapterState(chapter).checkpoints[stepId] ?? newRecord();
}

function setRecord(chapter, stepId, record) {
  const current = chapterState(chapter);
  setChapterState(chapter, { ...current, checkpoints: { ...current.checkpoints, [stepId]: record } });
}

function setEditor(chapter, stepId, code, answers) {
  const current = chapterState(chapter);
  setChapterState(chapter, { ...current, editors: { ...current.editors, [stepId]: { code, answers } } });
}

function hasProgress(saved) {
  if (!saved) return false;
  return (
    saved.lessonsDone.length > 0 ||
    Object.keys(saved.editors).length > 0 ||
    Object.keys(saved.checkpoints).length > 0 ||
    Object.values(saved.journal).some((entry) => entry.trim() !== "")
  );
}

function allPoints() {
  return Object.values(state.chapters).reduce((sum, saved) => sum + totalPoints(saved), 0);
}

// ---------------------------------------------------------------- Theme (R-36)

const darkQuery = matchMedia("(prefers-color-scheme: dark)");

function effectiveTheme() {
  if (state.theme === "light" || state.theme === "dark") return state.theme;
  return darkQuery.matches ? "dark" : "light";
}

function applyTheme() {
  root.dataset.theme = effectiveTheme();
}

function setTheme(theme) {
  state = { ...state, theme };
  store.save(state);
  applyTheme();
}

applyTheme();
darkQuery.addEventListener("change", applyTheme);

// ---------------------------------------------------------------- Text and chapters

// This file's address, kept in a variable on purpose. Vite's dev server (npm run dev)
// rewrites new URL(`...${x}`, import.meta.url) into a list of the files it can see,
// which leaves out text/ and chapters/, so the page came up blank. With a variable,
// Vite leaves the line alone, and the built game works the same.
const moduleUrl = import.meta.url;

async function getJson(relative) {
  const response = await fetch(new URL(`../${relative}`, moduleUrl));
  if (!response.ok) throw new Error(`${relative}: ${response.status}`);
  return response.json();
}

function t(key, values) {
  const template = ui[key];
  if (template === undefined) {
    console.error(`Missing text in ui.json: ${key}`);
    return key;
  }
  return fill(template, values);
}

const STATUS_KEYS = {
  done: "status.done",
  open: "status.open",
  locked: "status.locked",
  earned: "status.earned",
  reviewed: "status.reviewed",
};

// ---------------------------------------------------------------- Screens

let refs = {};

function button(label, kind, onClick, attributes = {}) {
  const element = h("button", { type: "button", class: `btn btn-${kind}`, ...attributes, text: label });
  element.addEventListener("click", onClick);
  return element;
}

function beginScreen() {
  runButtons = [];
  refs = {};
  app.replaceChildren();
  showStorageNote();
}

function showStorageNote() {
  if (!storageBlocked || !ui || app.querySelector(".storage-note")) return;
  app.prepend(h("p", { class: "storage-note", role: "status", text: t("storage.blocked") }));
}

function focusHeading() {
  app.querySelector("h1")?.focus();
}

// The start screen (R-29). Every visit opens here.
function showStart({ focus = false } = {}) {
  beginScreen();
  const withProgress = chapters.find((chapter) => hasProgress(state.chapters[chapter.id]));
  let saved = null;
  let actions;
  if (withProgress) {
    const progress = state.chapters[withProgress.id];
    const checkpoints = withProgress.steps.filter((step) => step.kind === "checkpoint");
    saved = h("p", {
      class: "saved",
      text: t("start.saved", {
        number: withProgress.number,
        passed: checkpoints.filter((cp) => progress.checkpoints[cp.id]?.passed).length,
        total: checkpoints.length,
        points: totalPoints(progress),
      }),
    });
    actions = [
      button(t("start.keep_going"), "primary", () => keepGoing()),
      button(t("start.start_fresh"), "secondary", (event) => openStartFresh(event.currentTarget)),
      button(t("start.use_code"), "secondary", (event) => openSaveCode(event.currentTarget)),
    ];
  } else {
    actions = [
      button(t("start.start"), "primary", () => startChapter(chapters[0])),
      button(t("start.use_code"), "secondary", (event) => openSaveCode(event.currentTarget)),
    ];
  }
  app.append(
    h(
      "main",
      { class: "start", id: "main" },
      h(
        "section",
        { class: "panel start-panel stack", "aria-labelledby": "start-title" },
        h("img", {
          class: "wordmark",
          src: new URL("../img/dpa-wordmark.png", moduleUrl).href,
          alt: t("start.wordmark"),
          width: "1035",
          height: "232",
        }),
        h("h1", { id: "start-title", class: "product-name", tabindex: "-1", text: t("product") }),
        h("p", { class: "tagline", text: t("start.tagline") }),
        saved,
        h("div", { class: "actions" }, actions),
      ),
    ),
  );
  if (focus) focusHeading();
}

function keepGoing() {
  const chapter = chapters.find((c) => hasProgress(state.chapters[c.id])) ?? chapters[0];
  go(chapter, currentStep(chapter, chapterState(chapter)));
}

function startChapter(chapter) {
  if (!state.chapters[chapter.id]) setChapterState(chapter, newChapterState());
  go(chapter, currentStep(chapter, chapterState(chapter)));
}

function go(chapter, stepId) {
  const target = stepStates(chapter, chapterState(chapter)).find((step) => step.id === stepId);
  if (!target || target.state === "locked") return;
  if (stepId === "journal") showJournal(chapter);
  else {
    const step = chapter.steps.find((s) => s.id === stepId);
    if (step.kind === "lesson") showLesson(chapter, step);
    else showCheckpoint(chapter, step);
  }
}

// The chapter frame: the header banner and the route of steps (spec 6.1).
function mount(chapter, currentId, main) {
  refs.chapter = chapter;
  refs.currentId = currentId;
  refs.header = renderHeader(chapter);
  refs.route = renderRoute(chapter, currentId);
  app.append(refs.header, refs.route, main);
  focusHeading();
}

function renderHeader(chapter) {
  refs.pointsNum = h("span", { class: "points-num", text: String(allPoints()) });
  return h(
    "header",
    { class: "bar" },
    h("span", { class: "product", text: t("product") }),
    h(
      "div",
      { class: "banner" },
      h(
        "span",
        {},
        t("header.chapter", { number: chapter.number }),
        h("span", { class: "banner-long", text: t("header.chapter_title", { title: chapter.title }) }),
      ),
    ),
    h(
      "div",
      { class: "bar-end" },
      h("span", { class: "points" }, t("header.points"), " ", refs.pointsNum),
      button(t("header.copy"), "bar", (event) => copyProgress(event.currentTarget)),
      button(t("header.more"), "bar", (event) => openMore(event.currentTarget)),
    ),
  );
}

function renderRoute(chapter, currentId) {
  const saved = chapterState(chapter);
  let lessonNumber = 0;
  let checkpointNumber = 0;
  const states = stepStates(chapter, saved);
  const currentIndex = states.findIndex((step) => step.id === currentId);
  const stops = states.map((step, index) => {
    let name;
    if (step.kind === "lesson") name = t("route.lesson", { n: ++lessonNumber });
    else if (step.kind === "checkpoint") name = t("route.checkpoint", { n: ++checkpointNumber });
    else name = t("route.journal");
    const status = t(STATUS_KEYS[step.state]);
    const stateText =
      step.state === "earned" || step.state === "reviewed"
        ? t("route.points", { status, points: saved.checkpoints[step.id].points })
        : status;
    const content = [
      h("span", { class: "stop-name", text: name }),
      " ",
      h("span", { class: "stop-state", text: stateText }),
    ];
    const isCurrent = step.id === currentId;
    const card =
      step.state === "locked"
        ? h("div", { class: "stop-card", "aria-disabled": "true" }, content)
        : button("", "stop", () => go(chapter, step.id), {
            class: "stop-card",
            "aria-current": isCurrent ? "step" : null,
          });
    if (step.state !== "locked") card.replaceChildren(...content);
    const classes = ["stop", `is-${step.state}`];
    if (isCurrent) classes.push("is-current");
    if (index > currentIndex) classes.push("is-ahead");
    return h("li", { class: classes.join(" ") }, card);
  });
  return h("nav", { class: "route", "aria-label": t("route.label", { number: chapter.number }) }, h("ol", {}, stops));
}

function refreshChrome() {
  refs.pointsNum.textContent = String(allPoints());
  const route = renderRoute(refs.chapter, refs.currentId);
  refs.route.replaceWith(route);
  refs.route = route;
}

// ---------------------------------------------------------------- Code, output, and Keeper

function answerLines(text) {
  return text === "" ? [] : text.split(/\r?\n/);
}

function renderTranscript(target, transcript) {
  target.replaceChildren();
  transcript.forEach((entry, index) => {
    if (index > 0) target.append("\n");
    if ("out" in entry) target.append(entry.out);
    else {
      target.append(entry.prompt);
      if (entry.answer != null) target.append(h("b", { class: "answer", text: entry.answer }));
    }
  });
}

function transcriptPre(transcript) {
  const pre = h("pre", { class: "terminal", tabindex: "0" });
  renderTranscript(pre, transcript);
  return pre;
}

function showKeeper(error) {
  const box = refs.keeper;
  box.replaceChildren();
  if (!error) {
    box.hidden = true;
    return;
  }
  const message = keeperMessage(error, keeper);
  box.append(
    h("span", { id: "keeper-label", class: "keeper-label", text: t("keeper.label") }),
    h("p", { class: "keeper-text" }, inline(message.text)),
  );
  if (message.steps.length)
    box.append(
      h(
        "ol",
        { class: "debug-first" },
        message.steps.map((s) => h("li", { text: s })),
      ),
    );
  if (message.line != null) box.append(h("p", { class: "where", text: t("keeper.where", { line: message.line }) }));
  if (message.raw) box.append(h("code", { class: "raw", text: message.raw }));
  box.hidden = false;
}

// The Answers box shows every answer without scrolling: two rows, as in mockup A,
// and one more for each line past two.
function fitAnswers(box) {
  box.rows = Math.max(2, box.value.split("\n").length);
}

// The right side of a lesson or checkpoint: editor, Answers, buttons, output, and Keeper.
function codeWork({ chapter, step, code, answers, actions, extra = [], note }) {
  const save = () => setEditor(chapter, step.id, editor.value, answersBox.value);
  const primary = actions[0].action;
  const editor = createEditor({
    id: "code",
    label: t("editor.label"),
    note: t("editor.note"),
    value: code,
    onChange: save,
    onRun: () => act(primary),
  });
  const answersBox = h("textarea", {
    id: "answers",
    class: "code answers",
    rows: "2",
    spellcheck: "false",
    autocapitalize: "off",
    autocomplete: "off",
    autocorrect: "off",
    wrap: "off",
  });
  answersBox.value = answers;
  fitAnswers(answersBox);
  answersBox.addEventListener("input", () => {
    fitAnswers(answersBox);
    save();
  });
  answersBox.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      act(primary);
    }
  });

  const buttons = actions.map(({ action, key }) => {
    const element = h("button", { type: "button", class: "btn btn-primary", "data-action": action });
    element.addEventListener("click", () => act(action));
    runButtons.push({ button: element, key, action });
    return element;
  });

  refs.step = step;
  refs.editor = editor;
  refs.answers = answersBox;
  refs.outputNote = h("span", { class: "note" });
  refs.output = h("pre", { class: "terminal output", role: "log", "aria-labelledby": "output-title", tabindex: "0" });
  refs.result = h("section", {
    class: "result stack",
    "aria-label": t("result.label"),
    "aria-live": "polite",
    hidden: true,
  });
  refs.keeper = h("section", {
    class: "keeper stack",
    "aria-labelledby": "keeper-label",
    "aria-live": "polite",
    hidden: true,
  });

  const section = h(
    "section",
    { class: "panel work stack", "aria-label": t("work.label") },
    editor.element,
    h(
      "div",
      { class: "field" },
      h("label", { class: "field-label", for: "answers", text: t("answers.label") }),
      answersBox,
    ),
    h("div", { class: "actions" }, buttons, extra, h("span", { class: "note", text: note })),
    refs.result,
    h(
      "div",
      { class: "field" },
      h("div", { class: "out-head" }, h("h2", { id: "output-title", text: t("output.title") }), refs.outputNote),
      refs.output,
    ),
    refs.keeper,
  );
  updateRunButtons();
  return { section, editor, answersBox };
}

async function act(action) {
  if (root.dataset.python !== "ready" || pending) return;
  const { chapter, step } = refs;
  pending = action;
  updateRunButtons();
  try {
    if (action === "check") {
      await doCheck(chapter, step);
    } else {
      const result = await runner.run(refs.editor.value, answerLines(refs.answers.value));
      if (refs.step !== step) return;
      refs.result.hidden = true;
      refs.result.replaceChildren();
      renderTranscript(refs.output, result.transcript);
      const notes = [];
      if (action === "try") notes.push(t("output.from_try"));
      if (!result.transcript.length && !result.error) notes.push(t("output.nothing"));
      refs.outputNote.textContent = notes.join(" ");
      showKeeper(result.error);
    }
  } finally {
    pending = null;
    updateRunButtons();
  }
}

// ---------------------------------------------------------------- Lessons (R-08, R-09)

function showLesson(chapter, step) {
  beginScreen();
  const lessons = chapter.steps.filter((s) => s.kind === "lesson");
  const n = lessons.indexOf(step) + 1;
  const saved = chapterState(chapter).editors[step.id];
  const work = codeWork({
    chapter,
    step,
    code: saved?.code ?? step.example.code.join("\n"),
    answers: saved?.answers ?? step.example.answers.join("\n"),
    actions: [{ action: "run", key: "button.run" }],
    extra: [button(t("button.reset"), "secondary", () => resetExample(chapter, step))],
    note: t("lesson.actions_note"),
  });
  work.section.append(
    h(
      "div",
      { class: "actions next-row" },
      button(t("button.next"), "primary", () => nextFromLesson(chapter, step)),
    ),
  );
  const text = h(
    "section",
    { class: "panel task stack", "aria-labelledby": "step-title" },
    h("h1", { id: "step-title", tabindex: "-1", text: t("lesson.heading", { n, title: step.title }) }),
    n === 1
      ? h(
          "div",
          { class: "story stack" },
          chapter.intro.map((p) => h("p", {}, inline(p))),
        )
      : null,
    step.body.map((p) => h("p", {}, inline(p))),
    h("h2", { text: t("lesson.try_this") }),
    h("p", {}, inline(step.try_this)),
  );
  mount(chapter, step.id, h("main", { class: "layout layout-lesson", id: "main" }, text, work.section));
}

function resetExample(chapter, step) {
  refs.editor.setValue(step.example.code.join("\n"));
  refs.answers.value = step.example.answers.join("\n");
  fitAnswers(refs.answers);
  setEditor(chapter, step.id, refs.editor.value, refs.answers.value);
  refs.output.replaceChildren();
  refs.outputNote.textContent = "";
  showKeeper(null);
}

function nextFromLesson(chapter, step) {
  setChapterState(chapter, markLessonDone(chapterState(chapter), step.id));
  const index = chapter.steps.indexOf(step);
  const next = chapter.steps[index + 1]?.id ?? "journal";
  const states = stepStates(chapter, chapterState(chapter));
  const target =
    states.find((s) => s.id === next)?.state === "locked" ? currentStep(chapter, chapterState(chapter)) : next;
  go(chapter, target);
}

// ---------------------------------------------------------------- Checkpoints

function showCheckpoint(chapter, step) {
  beginScreen();
  const checkpoints = chapter.steps.filter((s) => s.kind === "checkpoint");
  const n = checkpoints.indexOf(step) + 1;
  const saved = chapterState(chapter).editors[step.id];
  const work = codeWork({
    chapter,
    step,
    code: saved?.code ?? step.starter.code.join("\n"),
    answers: saved?.answers ?? step.starter.answers.join("\n"),
    actions: [
      { action: "try", key: "button.try" },
      { action: "check", key: "button.check" },
    ],
    note: t("checkpoint.actions_note"),
  });
  const task = h(
    "section",
    { class: "panel task stack", "aria-labelledby": "step-title" },
    h("h1", { id: "step-title", tabindex: "-1", text: t("checkpoint.heading", { n, title: step.title }) }),
    storyLines(step.story),
    step.task.map((p) => h("p", {}, inline(p))),
    h("h2", { text: t("checkpoint.example_run") }),
    transcriptPre(step.example_run),
  );
  refs.hints = h("section", { class: "panel hints stack", "aria-labelledby": "hints-title" });
  mount(chapter, step.id, h("main", { class: "layout", id: "main" }, task, work.section, refs.hints));
  renderHints(chapter, step);
}

function storyLines(paragraphs) {
  return h(
    "div",
    { class: "story stack" },
    paragraphs.map((p) => h("p", {}, inline(p))),
  );
}

function nextStepAfter(chapter, step) {
  const index = chapter.steps.indexOf(step);
  const next = chapter.steps[index + 1]?.id ?? "journal";
  const found = stepStates(chapter, chapterState(chapter)).find((s) => s.id === next);
  return found && found.state !== "locked" ? next : null;
}

async function doCheck(chapter, step) {
  const code = refs.editor.value;
  // An empty editor or the unchanged starter doesn't run or count (R-41).
  if (isFree(code, step.starter.code.join("\n"))) {
    showFreeCheck();
    return;
  }
  const version = stateVersion;
  const result = await runner.check(code, step.sets);
  if (version !== stateVersion) return;

  // Read the record after the run, not before it. Hints and the worked solution stay
  // usable while a Check runs, and what the scholar opened then has to stay (R-19, R-20).
  const before = recordFor(chapter, step.id);
  const repeat = isRepeat(before, code);
  const after = afterCheck(before, result.passed, code);
  if (after !== before) setRecord(chapter, step.id, after);

  // The scholar may have moved to another step while the Check ran. The result is saved
  // either way, and only shown if this checkpoint is still on screen.
  if (refs.step !== step) {
    if (refs.chapter === chapter) refreshChrome();
    return;
  }

  const shown = result.sets.at(-1) ?? null;
  renderTranscript(refs.output, shown?.transcript ?? []);
  refs.outputNote.textContent = shown ? t("output.from_check", { n: result.sets.length, total: step.sets.length }) : "";
  showKeeper(keeperAfterCheck(result));
  showCheckResult(chapter, step, result, { repeat, before, after });
  refreshChrome();
  renderHints(chapter, step);
}

function lineList(key, items) {
  const id = `list-${key.replace(".", "-")}`;
  return h(
    "div",
    { class: "line-list" },
    h("h4", { id, text: t(key) }),
    h(
      "ul",
      { class: "lines", "aria-labelledby": id },
      items.length ? items.map((item) => h("li", { text: item })) : h("li", { class: "none", text: t("result.none") }),
    ),
  );
}

function nearView(expected, near) {
  return h(
    "div",
    { class: "near stack" },
    h("p", { text: t("result.near") }),
    h("p", { class: "near-label", text: t("result.near_expected") }),
    h("pre", { class: "terminal near-line", tabindex: "0" }, expected),
    h("p", { class: "near-label", text: t("result.near_got") }),
    h(
      "pre",
      { class: "terminal near-line", tabindex: "0" },
      near.line,
      "\n",
      h("span", { class: "caret", text: " ".repeat(near.at) + "^" }),
    ),
  );
}

// The output, Keeper, and the record stay as they were.
function showFreeCheck() {
  const box = refs.result;
  box.replaceChildren(h("h3", { text: t("result.free") }), h("p", { text: t("result.free_note") }));
  box.hidden = false;
}

function showCheckResult(chapter, step, result, { repeat, before, after }) {
  const box = refs.result;
  box.replaceChildren();
  box.hidden = false;
  if (result.passed) showPassed(box, chapter, step, { before, after });
  else showNotYet(box, step, result, repeat);
}

// The center line shows each time a Check passes, Earned or Reviewed (R-42).
function showPassed(box, chapter, step, { before, after }) {
  let message;
  if (before.passed) message = t("result.already");
  else if (after.solutionViewed) message = t("result.reviewed");
  else message = t("result.earned", { points: after.points });
  box.append(h("h3", { text: t("result.passed") }), storyLines(step.story_passed), h("p", { text: message }));
  const next = nextStepAfter(chapter, step);
  if (next)
    box.append(
      h(
        "div",
        { class: "actions" },
        button(t("result.next"), "primary", () => go(chapter, next)),
      ),
    );
}

function showNotYet(box, step, result, repeat) {
  const total = step.sets.length;
  const shown = result.sets.at(-1);
  const n = result.sets.length;
  box.append(h("h3", { text: t("result.not_yet") }));
  if (result.timedOut) box.append(h("p", { text: t("result.timeout") }));
  else if (shown?.error) box.append(h("p", { text: t("result.error", { n, total }) }));
  else box.append(h("p", { text: t("result.set", { n, total }) }));
  if (repeat) box.append(h("p", { class: "note repeat", text: t("result.repeat") }));
  if (!shown || shown.error) return;

  box.append(
    lineList("result.answers", shown.answers),
    lineList("result.expected", shown.expected),
    lineList("result.got", shown.got),
  );
  if (shown.missing != null) {
    box.append(h("p", {}, t("result.missing"), " ", h("code", { class: "missing", text: shown.missing })));
  }
  if (shown.near) box.append(nearView(shown.missing, shown.near));
}

// Hints, the worked solution, and How points work (R-19, R-20, R-22).
function renderHints(chapter, step, { focusNewest = false } = {}) {
  const cp = recordFor(chapter, step.id);
  const panel = refs.hints;
  panel.replaceChildren(h("h2", { id: "hints-title", text: t("hints.title") }));
  if (cp.hintsOpened === 0) panel.append(h("p", { text: t("hints.note") }));
  if (cp.hintsOpened > 0) {
    const items = step.hints
      .slice(0, cp.hintsOpened)
      .map((hint, index) =>
        h("li", { tabindex: "-1" }, h("strong", { text: t("hints.item", { n: index + 1 }) }), " ", inline(hint)),
      );
    panel.append(h("ul", { class: "hint-list" }, items));
    if (focusNewest) items.at(-1).focus();
  }
  if (!cp.passed && hintsOpen(cp) && cp.hintsOpened < step.hints.length) {
    panel.append(
      button(t("hints.button", { n: cp.hintsOpened + 1, total: step.hints.length }), "secondary", () => {
        setRecord(chapter, step.id, openHint(recordFor(chapter, step.id), step.hints.length));
        renderHints(chapter, step, { focusNewest: true });
      }),
    );
  }
  if (!cp.passed && solutionOpen(cp) && !cp.solutionViewed) {
    panel.append(
      button(t("solution.button"), "secondary", (event) => openSolutionDialog(chapter, step, event.currentTarget)),
    );
  }
  if (cp.solutionViewed) panel.append(solutionView(step));
  panel.append(
    h(
      "p",
      {},
      button(t("points.link"), "link", (event) => openPoints(event.currentTarget)),
    ),
  );
}

function solutionView(step) {
  return h(
    "section",
    { class: "solution stack", "aria-labelledby": "solution-title" },
    h("h3", { id: "solution-title", tabindex: "-1", text: t("solution.title") }),
    h("p", { class: "note", text: t("solution.read_only") }),
    h("pre", { class: "terminal", tabindex: "0" }, step.solution.code.join("\n")),
    h(
      "ul",
      {},
      step.solution.notes.map((note) => h("li", {}, inline(note))),
    ),
  );
}

// ---------------------------------------------------------------- Journal and chapter complete

function showJournal(chapter) {
  beginScreen();
  const saved = chapterState(chapter);
  const fields = chapter.journal.map((entry) => {
    const id = `journal-${entry.id}`;
    const box = h("textarea", { id, class: "journal-box", rows: "4" });
    box.value = saved.journal[entry.id] ?? "";
    box.addEventListener("input", () => {
      const now = chapterState(chapter);
      setChapterState(chapter, { ...now, journal: { ...now.journal, [entry.id]: box.value } });
    });
    return h("div", { class: "field" }, h("label", { class: "field-label", for: id, text: entry.prompt }), box);
  });
  const main = h(
    "main",
    { class: "layout-single", id: "main" },
    h(
      "section",
      { class: "panel stack", "aria-labelledby": "step-title" },
      h("h1", { id: "step-title", tabindex: "-1", text: t("journal.heading") }),
      h("p", { text: t("journal.note") }),
      fields,
      h(
        "div",
        { class: "actions" },
        button(t("journal.finish"), "primary", () => showComplete(chapter)),
      ),
    ),
  );
  mount(chapter, "journal", main);
}

function showComplete(chapter) {
  store.flush();
  beginScreen();
  const main = h(
    "main",
    { class: "layout-single", id: "main" },
    h(
      "section",
      { class: "panel stack complete", "aria-labelledby": "step-title" },
      h("h1", { id: "step-title", tabindex: "-1", text: t("complete.heading", { number: chapter.number }) }),
      h("p", { class: "complete-points", text: t("complete.points", { points: totalPoints(chapterState(chapter)) }) }),
      chapter.outro.map((p) => h("p", {}, inline(p))),
      h(
        "div",
        { class: "actions" },
        button(t("complete.copy"), "primary btn-large", (event) => copyProgress(event.currentTarget)),
      ),
      h("p", { class: "note", text: t("complete.copy_note") }),
    ),
  );
  mount(chapter, "journal", main);
}

// ---------------------------------------------------------------- Dialogs (spec 6.1 and 6.5)
// Built with <dialog> and showModal(). Esc closes them, and focus goes back to the
// button that opened them. Never alert, confirm, or prompt.

let dialogCount = 0;

function openDialog({ title, opener, build, className = "" }) {
  const titleId = `dialog-title-${++dialogCount}`;
  const dialog = h("dialog", { class: `dialog stack ${className}`, "aria-labelledby": titleId });
  const close = () => dialog.close();
  dialog.append(h("h2", { id: titleId, text: title }), ...build(close, dialog));
  document.body.append(dialog);
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (opener?.isConnected && !document.querySelector("dialog[open]")) opener.focus();
  });
  dialog.showModal();
  return dialog;
}

function openMore(opener) {
  openDialog({
    title: t("more.title"),
    opener,
    build: (close) => {
      const themeButton = button("", "secondary", () => {
        setTheme(effectiveTheme() === "dark" ? "light" : "dark");
        themeButton.textContent = themeLabel();
      });
      themeButton.textContent = themeLabel();
      return [
        h(
          "div",
          { class: "stack menu" },
          button(t("more.use_code"), "secondary", () => {
            close();
            openSaveCode(opener);
          }),
          button(t("more.start_fresh"), "secondary", () => {
            close();
            openStartFresh(opener);
          }),
          themeButton,
          button(t("points.link"), "secondary", () => {
            close();
            openPoints(opener);
          }),
          button(t("dialog.close"), "secondary", close),
        ),
      ];
    },
  });
}

function themeLabel() {
  return effectiveTheme() === "dark" ? t("theme.use_light") : t("theme.use_dark");
}

function openPoints(opener) {
  openDialog({
    title: t("points.title"),
    opener,
    build: (close) => [
      h("p", { text: t("points.intro") }),
      h(
        "ul",
        { class: "points-table" },
        [
          "points.first",
          "points.later",
          "points.bonus",
          "points.solution",
          "points.try",
          "points.repeat",
          "points.free",
        ].map((key) => h("li", { text: t(key) })),
      ),
      h("p", { text: t("points.motivation") }),
      h("div", { class: "actions" }, button(t("dialog.close"), "secondary", close)),
    ],
  });
}

function openSolutionDialog(chapter, step, opener) {
  openDialog({
    title: t("solution_dialog.title"),
    opener,
    build: (close) => [
      h("p", { text: t("solution_dialog.body") }),
      h(
        "div",
        { class: "actions" },
        button(t("solution_dialog.open"), "primary", () => {
          setRecord(chapter, step.id, viewSolution(recordFor(chapter, step.id)));
          close();
          renderHints(chapter, step);
          refs.hints.querySelector("#solution-title")?.focus();
        }),
        button(t("solution_dialog.keep"), "secondary", close),
      ),
    ],
  });
}

function openStartFresh(opener) {
  openDialog({
    title: t("fresh.title"),
    opener,
    build: (close) => [
      h("p", { text: t("fresh.body") }),
      h(
        "div",
        { class: "actions" },
        button(t("fresh.confirm"), "primary", () => {
          close();
          startFresh();
        }),
        button(t("fresh.cancel"), "secondary", close),
      ),
    ],
  });
}

// Start fresh removes all Current data from this device (R-27).
function startFresh() {
  stateVersion++;
  store.clearAll();
  state = emptyState();
  applyTheme();
  showStart({ focus: true });
}

function openSaveCode(opener) {
  openDialog({
    title: t("code_dialog.title"),
    opener,
    build: (close) => {
      let decoded = null;
      const box = h("textarea", {
        id: "save-code-box",
        rows: "5",
        spellcheck: "false",
        autocapitalize: "off",
        autocomplete: "off",
      });
      const message = h("p", { class: "dialog-message", role: "alert" });
      const form = h(
        "div",
        { class: "stack" },
        h("label", { class: "field-label", for: "save-code-box", text: t("code_dialog.label") }),
        box,
        message,
        h(
          "div",
          { class: "actions" },
          button(t("code_dialog.load"), "primary", load),
          button(t("code_dialog.cancel"), "secondary", close),
        ),
      );
      const ask = h("div", { class: "stack", hidden: true });

      function load() {
        const result = decodeSaveCode(box.value);
        if (!result.ok) {
          message.textContent = t("code_dialog.bad");
          box.focus();
          return;
        }
        decoded = result.state;
        if (chapters.some((chapter) => hasProgress(state.chapters[chapter.id]))) {
          form.hidden = true;
          ask.hidden = false;
          ask.querySelector("button").focus();
          return;
        }
        restore();
      }

      function restore() {
        stateVersion++;
        state = { ...decoded, format: 1, theme: state.theme };
        store.save(state);
        store.flush();
        close();
        keepGoing();
      }

      ask.append(
        h("p", { text: t("code_dialog.replace") }),
        h(
          "div",
          { class: "actions" },
          button(t("code_dialog.replace_yes"), "primary", restore),
          button(t("code_dialog.replace_no"), "secondary", close),
        ),
      );
      return [form, ask];
    },
  });
}

// ---------------------------------------------------------------- Copy my progress (R-25)

const toast = h("p", { class: "toast", role: "status" });
let toastTimer = null;

function showToast(text) {
  toast.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.textContent = "";
  }, 8000);
}

async function copyProgress(opener) {
  const text = progressSummary({ chapters, state, date: new Date(), ui });
  try {
    await navigator.clipboard.writeText(text);
    showToast(t("copy.done"));
  } catch {
    const dialog = openDialog({
      title: t("copy.title"),
      opener,
      build: (close) => {
        const box = h("textarea", { id: "summary-box", rows: "12", readonly: true, spellcheck: "false" });
        box.value = text;
        return [
          h("p", { text: t("copy.manual") }),
          h("label", { class: "field-label", for: "summary-box", text: t("copy.label") }),
          box,
          h("div", { class: "actions" }, button(t("dialog.close"), "secondary", close)),
        ];
      },
    });
    const box = dialog.querySelector("#summary-box");
    box.focus();
    box.select();
  }
}

// ---------------------------------------------------------------- Start

[ui, keeper, chapters] = await Promise.all([
  getJson("text/ui.json"),
  getJson("text/keeper.json"),
  loadChapters(getJson),
]);
document.body.append(toast);
showStart();
