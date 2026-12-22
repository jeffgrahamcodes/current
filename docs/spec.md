# Spec: Current

This is Current as it stands today: the problem it solves, what it does, and how it's built. Read it first. It is the authority on how the product behaves.

Each change has its own folder, `docs/changes/<branch>/`, with an `intent.md` (what the change is for) and a `plan.md` (how it gets built). When a change is done, this spec is updated to describe the product as it then stands. The look and tone follow the `brand` skill (`.claude/skills/brand/SKILL.md`). The stack and commands are in `docs/TECH_STACK.md`.

Last updated 2026-12-22, with the `playtest` change (`docs/changes/playtest/`), which reworked Chapter 1 before the January 2027 playtest. The game is built and `npm run check` passes, `npm test` included. It's live on Vercel at https://current-omega-beige.vercel.app/, but not tested on school Chromebooks yet (section 10).

## 1. Product

### 1.1 Problem

Ninth graders at Digital Pioneers Academy start with very different experience. Some have never written a line of code, and a few have already decided coding isn't for them. Lessons alone don't give scholars a reason to keep going when Python gets hard, like when an error message shows up in red or a loop won't stop. Scholars need a place to practice between lessons that feels like their own story, tells them clearly what went wrong, and never makes a wrong answer feel like a verdict on them.

### 1.2 What Current is

Current is a browser-based story game that teaches Python through the Python course. Scholars restore the neighborhood tech center after a storm knocks out the power on their block. Each chapter is a district of the story, and each one teaches a unit from the DPA High School CS Scope and Sequence, in order. Chapter content lives in data files, so a new chapter is a new file and one line in an index, with no change to the game logic.

Today Current has the chapter engine and Chapter 1, "Open the Doors." Chapter 1 fits in one class period of 40 to 50 minutes: 4 short lessons and 3 checkpoints, taking turns.

A chapter plays like this:

- **Lessons and checkpoints take turns.** A lesson explains one idea in plain language and gives an example the scholar can run, change, and run again. The output or error appears right under it. When an example calls `input()`, the scholar types answers in an Answers box under the editor, one per line. The box starts with sample answers. Each checkpoint comes right after the lessons it needs and uses only what they teach, so a scholar writes a first program after two short lessons. The first time through, a checkpoint waits until the lessons before it are done. On a replay, the lessons can be skipped.
- **Checkpoints.** Each one opens with a line or two of story on why the crew needs it, and a passing Check says what changed in the center. The editor starts with starter code that helps less each time: notes and a line of code, then notes only, then nothing. **Try** runs the scholar's code with the Answers box. It's free practice and never counts as an attempt. **Check** runs the code with scripted answer sets, at least two, so hard-coded output can't pass. It passes when the expected lines appear among the printed lines, in order (section 4.2). A Check on an empty editor, or on starter code nobody has changed, doesn't run and doesn't count.
- **Keeper,** the crew's voice, turns common Python errors into a plain next step, including a built-in name with a stray capital, such as `Print`, and curly quotes pasted from a document. When a Check doesn't pass because the code never calls `input()`, Keeper says so. For any other error, Keeper shows the raw error with the **Debug First** checklist (section 4.4).
- **Hints and points.** Hints unlock after a Check that doesn't pass, and each one appears only when the scholar asks. The worked solution unlocks after three, and the scholar still finishes with a passing Check. Pioneer Points are awarded once per checkpoint (section 5.3).
- **Crew journal.** Two reflection prompts end the chapter, about what the scholar tried first and what they already knew.
- **Saving and sharing.** The game saves to the browser as the scholar plays. **Copy my progress** gives a text summary with checkpoints, points, journal entries, and a save code. Scholars paste it wherever the teacher collects work, such as Google Classroom. Pasting the save code into the game on any Chromebook picks up where they left off. **Start fresh** clears the device for the next scholar.

### 1.3 Chapters

| Chapter | Teaches | State |
| --- | --- | --- |
| 1. Open the Doors | Variables, input, print, joining text, and converting between text and numbers (Unit 3) | Built |
| 2. The Bus Route | Conditionals (Unit 5) | Planned |
| 3. Night Walk | While and for loops (Unit 7) | Planned |
| 4. The Toolbox | Functions (Unit 9) | Planned |
| 5. The Corner Store Ledger | Lists and dictionaries (Units 12 and 13) | Planned |
| 6. The Radio Code | String methods and slicing (Unit 10), out of unit order on purpose | Planned |
| 7. The Network Logs | Reading and writing files (Unit 15) | Planned |
| Finale: Your Block | The capstone, where scholars build a map of their own block | Planned |

Chapters 2 and beyond follow after Chapter 1 is tested with scholars.

### 1.4 People and systems

- **Scholars** play on shared school Chromebooks during class, and may use a different Chromebook from one class to the next.
- **Jeff** reviews chapters before classroom use, reads the progress summaries scholars paste in, and decides what goes to scholars. He sees progress and journal entries only through those summaries. There is no teacher dashboard.
- **The browser** runs the page and the Python runtime.
- **Pyodide 0.26.4** (Python 3.12) is the Python runtime, served from the game's own site.
- **Hosting** is static files on Vercel, with Render as the backup if the school filter blocks Vercel. The school has approved both.
- **The place scholars paste summaries,** such as Google Classroom.
- **The DPA High School CS Scope and Sequence SY26-27** sets the unit order for each chapter.

Playtests are a normal class activity under the school's existing consent. The game collects no data, and playtest notes record no names.

### 1.5 Constraints

- Runs in a browser on a school Chromebook with no install, no plugins, and no admin rights.
- Python runs through Pyodide, served from the game's own site and not from a CDN. There is no server code.
- Progress can't depend on staying on one device, since scholars share Chromebooks.
- Chapter 1 uses only Unit 3 concepts: variables, input, print, str, int, and arithmetic.
- Checkpoints use scripted inputs. Scholars never type into a live prompt during a checkpoint.
- The game collects no personal data. Journal text and save codes leave the page only when a scholar copies them.
- Story text stays free of violence, crime, police, and real people or businesses.
- Scholar-facing text is written at about a 6th grade reading level, with short sentences.
- No scholar-facing text uses shaming language or the words "wrong" or "failed." This covers Keeper's lines, hints, labels, Check results, lessons, and the progress summary.
- Pioneer Points are for motivation only and don't count toward grades or rewards.

### 1.6 Out of scope

Accounts, leaderboards or comparisons between scholars, an AI chatbot, graphics beyond text and simple layout, automatic grades that replace the teacher's judgment, a direct link to the school's gradebook, a teacher dashboard, offline play or designing for play at home, tested screen reader support, and text in languages other than English.

### 1.7 Success criteria

Code and tests cite these as INT-01 to INT-09, by number.

1. A scholar opens the link on a school Chromebook on the school network, with nothing cached, and the first lesson example is ready to run within 20 seconds, with no install and no sign-in.
2. Student code that loops forever stops within 5 seconds, the page stays responsive, and Keeper explains that the code ran too long and suggests checking for a loop that never ends.
3. A checkpoint passes any correct program that prints the expected lines in order, ignoring spaces at the end of a line, blank lines, extra printed lines, and the text of `input()` prompts, and fails a program that hard-codes its output without reading input.
4. Every common Chapter 1 error listed in section 4.4 shows its matching Keeper line, unknown errors show the Debug First prompt with the raw error, and no Keeper line uses shaming language or the words "wrong" or "failed."
5. Hints appear only after a failed Check and only when clicked, the worked solution unlocks only after three failed Checks, and Try never counts as an attempt. Points match the points table and are awarded once per checkpoint, no matter how many times the scholar runs it.
6. A scholar's code, points, lesson progress, and journal entries survive a page refresh. A save code copied on one Chromebook restores them on another, and Start fresh clears them from the device. The game still runs, with a note, if browser storage is blocked.
7. A full playthrough of Chapter 1 sends no personal data anywhere, and every network request goes to the game's own site.
8. Before a chapter reaches scholars, 3 to 5 scholars have played it in class, their feedback is recorded with the date and grade levels but no names, and the changes are made. Before version 1 is called done, someone has played Chapter 1 end to end in a real browser on a school Chromebook, with no errors in the console.
9. Every action in Chapter 1 works with a keyboard alone, including moving out of the code editor. Text and controls meet WCAG AA contrast in light and dark mode, and the page stays usable at 200% zoom.

## 2. Requirements

Each requirement names the success criteria it serves, if any, and how it is tested. Manual checks that haven't happened yet say so.

### 2.1 Loading

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-01 | The page opens from a link with no install and no sign-in. Python starts loading in a worker as soon as the page opens. | INT-01 | Playwright |
| R-02 | Until Python is ready, run buttons are disabled and read "Python is loading." Lesson text is readable while it loads. | INT-01 | Playwright |
| R-03 | On a school Chromebook on the school network, with nothing cached, the first lesson example is ready to run within 20 seconds of opening the link. | INT-01 | Manual, timed, with a note in `docs/playtests/`. Not done yet. |

### 2.2 Running code

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-04 | All student code runs in a Web Worker, never on the page's main thread. | INT-02 | Playwright |
| R-05 | A run (a lesson Run, a Try, or a whole Check) stops 4.5 seconds after the code starts. The worker is ended and a new one starts. Keeper shows the timeout line. The page responds to typing and Tab during the run. | INT-02 | Playwright, Vitest |
| R-06 | Lesson Run and Try use the Answers box, one answer per line. The output panel shows each `input()` prompt with its answer, and the printed lines, in the order they happened. | | pytest, Playwright |
| R-07 | Output stops at 2,000 lines or 50,000 characters, with a Keeper line, so a runaway `print()` can't freeze the page. | | pytest, Playwright |

### 2.3 Lessons

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-08 | A lesson explains one idea and has one example the scholar can change and run. Output or the error appears right under it. Reset example restores the original. | | Playwright |
| R-09 | Lessons are never locked. The first time through, a checkpoint opens only after every lesson before it is done. A lesson is done when the scholar moves past its end with Next. Once the lessons are done, a replay can skip them. | | Vitest, Playwright |

### 2.4 Checkpoints

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-10 | Try runs the code with the Answers box. It never counts as an attempt and never changes points, hints, or the solution. | INT-05 | Vitest, Playwright |
| R-11 | Check runs the code once for each scripted answer set (at least 2; Chapter 1 uses 3). It passes only if, for every set, the code runs with no error and the expected lines appear among the printed lines in the same order. Extra printed lines are allowed. Trailing spaces are removed from each line and blank lines are dropped before comparing. Capitals, punctuation, and spaces inside or at the start of a line count. Prompt text is never compared. | INT-03 | pytest |
| R-12 | Every set in a checkpoint has different expected output, so hard-coded output can't pass. The reference solution passes every set. Both are checked against the chapter file. | INT-03 | pytest |
| R-13 | A Check that doesn't pass shows the first set that differs: the answers it used, the expected lines, the scholar's lines, and the first expected line it couldn't find. If a printed line matches that line apart from capitals, spaces, or punctuation, the view points to the first character that differs. If the code hit an error or ran too long, the result says so and Keeper explains it. If the code ran with no error but never called `input()`, Keeper says so (R-44). | | Playwright |
| R-14 | Answers a program doesn't read are ignored. Asking for more answers than a set has gives an EOFError and its Keeper line. | INT-03, INT-04 | pytest |
| R-15 | Checkpoints open in order. A checkpoint opens when the one before it is Earned or Reviewed. | | Vitest, Playwright |
| R-42 | Each checkpoint opens with a line or two of story above the task, on why the crew needs it. Every passing Check shows a line or two on what changed in the center, whether the checkpoint is Earned or Reviewed. Both come from the chapter file. | | pytest (every checkpoint has both), Playwright |
| R-43 | A checkpoint's editor starts with the starter code from the chapter file, and its Answers box with the first set's answers. Starters give less help as the chapter goes on, and the last one is empty. No starter passes a Check as it is. | | pytest, Playwright |

### 2.5 Keeper

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-16 | Each error on Keeper's list (section 4.4) shows its Keeper line. When Python names a line, the Keeper box shows "main.py, line N," and Python's own error line appears in small code text below. | INT-04 | pytest, Vitest, Playwright |
| R-17 | Any other error shows the Debug First checklist and the raw error. | INT-04 | pytest, Vitest |
| R-18 | No Keeper line uses "wrong," any form of "fail," shaming words, or exclamation marks. | INT-04 | pytest text check, Jeff's review |
| R-44 | When a Check doesn't pass, and the set that didn't pass has answers, ran with no error, and never called `input()`, Keeper shows the `no-input` line. A program that calls `input()` but doesn't use the answer gets the usual "Not yet" view without it. A passing Check never shows it. | INT-03 | pytest, Vitest, Playwright |

### 2.6 Hints, solution, and points

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-19 | The hint button appears after the first Check that doesn't pass. Each click shows the next hint. No hint shows on its own. Once the checkpoint passes, no more hints open. | INT-05 | Vitest, Playwright |
| R-20 | The worked solution button appears after three Checks that don't pass. Viewing it is recorded, and the checkpoint stays Open. The scholar still finishes with a passing Check, which marks the checkpoint Reviewed with 0 points. | INT-05 | Vitest, Playwright |
| R-21 | Points are awarded once per checkpoint, on its first passing Check, by the points table in section 5.3. Later Checks, replays, refreshes, and restores never award them again. | INT-05 | Vitest, Playwright |
| R-22 | The header shows the total Pioneer Points. "How points work," linked from the hints panel and from More, explains the table in scholar language. | | Playwright |
| R-41 | A Check on code unchanged since the last Check that didn't pass shows the same result with a note, and doesn't count as a failed Check. A Check on empty code (nothing but comments, spaces, and blank lines) or on the unchanged starter is free: it doesn't run, shows "Nothing to check yet" with a note to add code first, doesn't count as an attempt, doesn't open hints, and doesn't change the points. In both cases, spaces at the end of a line and blank lines don't count as changes. | INT-05 | Vitest, Playwright |

### 2.7 Crew journal

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-23 | After the last checkpoint, the journal shows the chapter's two prompts. Answers save as the scholar types, may be left blank, and appear in the progress summary. Finish chapter leads to the chapter complete screen. | INT-06 | Vitest, Playwright |

### 2.8 Saving and sharing

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-24 | The code and Answers text in every editor, lesson progress, checkpoint records, points, journal entries, and the theme choice save to `localStorage` half a second after the last change, and at once when the page is hidden or closed. They survive a refresh. | INT-06 | Vitest, Playwright |
| R-25 | Copy my progress copies the summary (section 5.6). If the clipboard is blocked, the summary appears selected in a text box with "Press Ctrl+C to copy." | INT-06 | Vitest, Playwright |
| R-26 | Use a save code restores everything on another device, except the theme, which stays the device's own. If the device already has progress, the page asks before replacing it. A code that doesn't decode changes nothing and shows a plain message. | INT-06 | Vitest, Playwright |
| R-27 | Start fresh asks first, then removes all Current data from the device and returns to the start screen. | INT-06 | Vitest, Playwright |
| R-28 | If storage is blocked, the game runs from memory and shows a note at the top of every screen to copy progress before closing. | INT-06 | Vitest, Playwright |
| R-29 | Every visit opens on the start screen. If progress is saved, it shows the chapter, checkpoints, and points (not journal text) and asks "Is this yours?" | | Playwright |
| R-45 | Progress saved by the three-lesson Chapter 1, in the browser or in a save code, still loads with its code, Answers text, points, checkpoint records, finished lessons, and journal entries. The joining text lesson starts not done, so a checkpoint after it that hasn't passed waits for it. | INT-06 | Vitest, with a saved state and a save code from that version |

### 2.9 Privacy and network

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-30 | Every request goes to the game's own site, including Pyodide, fonts, and the favicon. There are no analytics and no requests other than GET. | INT-07 | Playwright |
| R-31 | The site sends the CSP and headers in section 8. | INT-07 | Playwright, against the local server and against the Vercel site. |
| R-32 | The game never asks for a name or any personal detail. | INT-07 | Vitest (no name in the summary), Jeff's review |

### 2.10 Access and look

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-33 | Every action works with a keyboard alone, with a visible focus ring. In the code editor, Tab indents, and Esc then Tab leaves. A note under the editor says so. | INT-09 | Playwright |
| R-34 | Text and controls meet WCAG AA contrast in light and dark mode. | INT-09 | Playwright with axe |
| R-35 | At 200% zoom on a 1366 by 768 screen (683 by 384 CSS pixels), the page is one column with no sideways scrolling, except inside the editor and output. | INT-09 | Playwright |
| R-36 | The theme follows the system setting, with a light and dark toggle that is saved. | INT-09 | Playwright |

### 2.11 Content rules

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-37 | All scholar-facing text lives in data files (chapter files, `keeper.json`, `ui.json`), so it can be checked and edited without touching code. | INT-04 | pytest (every `ui.json` key the code asks for exists), code review |
| R-38 | Scholar-facing text has no exclamation marks, no "wrong," and no form of "fail," and sentences are 20 words or fewer. With code and `{placeholders}` removed, each block of 10 words or more scores grade 7 or below on Flesch-Kincaid. Story text avoids the violence, crime, and police words in `tests/content/blocklist.txt`. Notes (`#` comments) in starter code follow the same rules. Jeff reviews for real people, businesses, and tone, and reads the shorter text the grade check skips. | INT-04 | pytest text check, Jeff's review |
| R-39 | Chapter 1 examples, starters, and solutions use only variables, `input`, `print`, `str`, `int`, and arithmetic. Each checkpoint's starter and solution use only what the lessons before it teach (section 7). | | pytest with Python's `ast` |

### 2.12 Release

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-40 | Before scholars use it, 3 to 5 scholars play Chapter 1 in class. Notes go in `docs/playtests/` with the date and grade levels and no names, and the changes are made. Someone plays Chapter 1 end to end on a school Chromebook with no console errors. | INT-08 | Playwright fails on console errors. The manual part isn't done yet. |

## 3. Architecture

```
 Browser tab (main thread)                         Web Worker
 +----------------------------------------+        +-------------------------------+
 | index.html, css/current.css, js/       |  run   | worker/python-worker.js       |
 |  app.js       screens, events, dialogs | -----> |  Pyodide 0.26.4 (Python 3.12) |
 |  engine.js    chapters, step states    | check  |  checker/checker.py           |
 |  progress.js  points, hints, solution  | <----- |    run_student()              |
 |  runner.js    worker, 4.5 s limit      | result |    check_student()            |
 |  keeper.js    error to Keeper text     |        |    classify_error()           |
 |  editor.js    code editor              |        +-------------------------------+
 |  storage.js   localStorage or memory   |
 |  savecode.js  save codes               |
 |  summary.js   progress summary         |
 |  hash.js      FNV-1a                   |
 |  dom.js, text.js  page and text helpers|
 +----------------------------------------+
        | fetch, same site only
        v
 chapters/index.json, chapters/chapter-1.json, text/keeper.json, text/ui.json
```

Plain JavaScript modules, no framework, and no build step beyond copying files. `index.html` is a shell, and `app.js` builds every screen. The main thread never runs Python. `engine.js`, `progress.js`, `keeper.js`, `savecode.js`, and `summary.js` don't touch the page, so Vitest covers them without a browser.

### 3.1 Repo layout

```
game/                    the game, served as static files
  index.html             page shell
  favicon.svg            white "C" on DPA Green
  img/dpa-wordmark.png   the DPA wordmark, black, for the start screen
  css/current.css        brand tokens and the layout, light and dark
  fonts/                 JetBrains Mono woff2 and its OFL license
  js/                    the modules in the diagram above
  worker/python-worker.js
  worker/tsconfig.json   tsc settings for the worker
  checker/checker.py
  chapters/index.json    the chapter files, in order
  chapters/chapter-1.json
  text/ui.json           labels, notes, dialog and summary text
  text/keeper.json       Keeper lines by rule, and the Debug First steps
  pyodide/0.26.4/        copied from the npm package on npm install, not committed
tests/
  checker/               pytest: running, matching, error rules
  content/               pytest: chapter data, Unit 3 only, text rules, blocklist.txt
  fixtures/              error-programs.json, shared by pytest and the Pyodide parity test
  js/                    Vitest: engine, progress, keeper, storage, save code, summary, parity
  hooks/                 Vitest: the Claude Code hooks and the subagents' settings
e2e/                     Playwright, with shared guards in fixtures.js
scripts/                 copy-pyodide.mjs, build.mjs, serve.mjs, test.mjs, check.mjs, steps.mjs
  claude-hooks/          the Claude Code hooks: check-on-stop, protect-env, readonly-reviewer, browser-output, browser-tools
docs/
  spec.md                this file
  changes/<branch>/      intent.md and plan.md for each change
  TECH_STACK.md, STANDARDS.md, STATUS.md, REVIEW.md, IMPROVE.md, BRAND.md, mockups/
vercel.json              headers and caching (section 8)
package.json             npm scripts, with Pyodide pinned at 0.26.4
pyproject.toml, uv.lock  pytest, pytest-cov, textstat, ruff, and ty through uv, with the ruff and ty settings
.python-version          3.12, the Python that Pyodide 0.26.4 runs
eslint.config.js         ESLint rules
tsconfig.json            tsc settings for game/js
.prettierrc.json         Prettier's width, 120
.prettierignore          what Prettier skips: docs, Markdown, lock files
.gitleaks-worktree.toml  gitleaks rules for the working tree, with the git-ignored .env allowed
vitest.config.js         Vitest, with the coverage scope and its 80% thresholds
lefthook.yml             the git pre-commit hook: format, lint rules, types, and gitleaks
.claude/settings.json    Claude Code hooks: check:quick when Claude stops, no edits to .env files, and the subagents' limits
.claude/agents/          the reviewer and ui-check subagents
.github/workflows/ci.yml CI on every push: gitleaks on the git history, then npm run check:quick
```

Adding Chapter 2 means adding `chapter-2.json` and one line in `chapters/index.json`.

## 4. Running and checking code

### 4.1 Worker messages

Page to worker:

- `{type: "run", id, code, answers: ["Jordan"]}` for a lesson Run or a Try.
- `{type: "check", id, code, sets: [{answers, expected}, ...]}` for a Check.

Worker to page:

- `{type: "ready"}` once Pyodide and `checker.py` are loaded.
- `{type: "load-error", message}` if they don't load.
- `{type: "started", id}` just before the student code runs.
- `{type: "result", id, result}` when it finishes.
- `{type: "failed", id, message}` if the checker itself throws. The page shows it as a Debug First error.

`runner.js` runs one program at a time. Its states are loading, ready, running, restarting, and broken. It starts a 4,500 ms timer on `started`. If no result arrives in time, it calls `worker.terminate()`, returns a result with the `timeout` rule, and starts a new worker. The timer covers a whole Check, across all its answer sets, so a Check never runs past the limit.

Run buttons say what Python is doing: "Python is loading" at first, "Running" on the button whose run is going, "Python is restarting" after a timeout until the new worker is ready, and "Python didn't start. Refresh the page." if the worker can't load. While a button can't run, it is marked disabled but stays readable.

### 4.2 `checker.py`

```python
def run_student(code: str, answers_json: str) -> str: ...   # returns JSON
def check_student(code: str, sets_json: str) -> str: ...    # returns JSON
def classify_error(exc) -> tuple[str, dict]: ...             # (rule, detail)
```

`run_student`:

1. Compile the code with the file name `main.py`, so line numbers match the editor.
2. Run it in a fresh namespace each time, with its own copy of the built-ins.
3. Replace `input()` with a function that takes the next answer, records the prompt and answer in the transcript, and raises `EOFError("EOF when reading a line")` when the answers run out. The prompt is never written to the printed lines.
4. Capture `print()` output. Text splits into lines at each newline. Text left without a newline when `input()` is called or the run ends counts as a line. Output stops at 2,000 lines or 50,000 characters, with an error that scholar code can't catch with `except Exception`.
5. Treat `exit()` as the end of the run, not an error.
6. Return `{lines, transcript, error}`. `transcript` lists `{prompt, answer}` and `{out}` entries in the order they happened, with `answer: null` for the `input()` that ran out. `error` is `null`, or `{type, message, line, rule, detail, text}`. `line` comes from the last traceback frame in `main.py`, or from the SyntaxError itself. `text` is Python's own last error line, including any "Did you mean" suggestion.

`check_student` runs `run_student` for each set in order and stops at the first set that doesn't pass. A set passes only if it ran with no error and every expected line was found, so a set that stops with an error doesn't pass even if the expected lines printed first. An EOFError in a Check gets the `eof-check` rule, with the set's number of answers as `{count}`. It returns `{passed, sets: [{answers, expected, got, transcript, error, passed, missing, near, no_input}]}`. `missing` is the first expected line not found in order. `near` is `{line, at}`: a printed line that matches the missing line apart from capitals, spaces, or punctuation, and the index of the first character that differs. Otherwise it is `null`. `no_input` is `true` when the set didn't pass, ran with no error, and has answers, but the code never called `input()`, so its transcript has no prompts. Keeper then shows the `no-input` line (section 4.4).

Normalizing before comparing: drop lines that are empty or only spaces, then remove trailing spaces from each line. Nothing else changes.

Matching walks the printed lines once, from the top. Each expected line must appear somewhere after the one matched before it. Printed lines in between are skipped.

The test sets and solutions ship to the browser, so a scholar with developer tools could read them. Points aren't grades, so this is accepted.

### 4.3 Matching cases

Each case has a pytest test.

| The scholar's program | Result |
| --- | --- |
| Prints `Lights to check: 12   ` (trailing spaces) | Passes |
| Prints a blank line before the expected lines | Passes |
| Uses the prompt `"Rooms? "` where the example used `"How many rooms? "` | Passes |
| Prints `lights to check: 12` | Not yet: capital letter |
| Prints `Lights to check:12` | Not yet: missing space |
| Prints `Lights to check: 12` for every set, without reading input | Not yet on set 2 |
| Prints a question with `print()` before `input()` | Passes: extra lines are allowed |
| Prints a leftover test line, such as `test Jordan` | Passes |
| Prints the expected lines in the opposite order | Not yet: the second line isn't found after the first |

A program could pass by printing the expected lines for every answer set, but only a scholar who already knew all the sets could write it, so the risk is small.

### 4.4 Error rules and Keeper lines

The common Chapter 1 errors are:

- SyntaxError and IndentationError, such as a missing quote or parenthesis, or a stray space at the start of a line.
- SyntaxError from curly quotes pasted from a document, such as `print(“Hi”)`.
- NameError, such as a typo in a variable name, or text missing its quotes.
- NameError from a built-in name with a stray capital, such as `Print` or `Input`.
- TypeError from mixing text and numbers, such as `"Age: " + 5`.
- ValueError from `int()` on text, such as `int("ten")`.
- EOFError, when the code calls `input()` more times than there are answers, in the Answers box or in a Check.
- ZeroDivisionError, such as dividing by an answer of 0.
- Code that runs too long. The game stops it after 4.5 seconds, so it always stops within 5 seconds.

Keeper also speaks when a Check doesn't pass because the code never calls `input()`, such as `name = "Jordan"`. That isn't an error, so it has its own rule, `no-input`, at the end of the table.

`classify_error()` checks the rules in this order and uses the first match. `timeout` comes from `runner.js`, and `eof-check` and `no-input` from `check_student`. Patterns are Python 3.12 messages. Keeper text lives in `text/keeper.json`, and `{line}`, `{name}`, `{fix}`, `{value}`, and `{count}` are filled in from the error. Under Keeper's line, the box shows "main.py, line N" when Python names a line, and Python's own error line in small code text.

| Rule | Matches | Keeper line |
| --- | --- | --- |
| `timeout` | No result 4.5 s after start | I stopped your code after about 5 seconds. Code that runs this long often has a loop that never ends. Look for a loop and check how it stops. |
| `eof-try` | `EOFError` during a Run or Try | Your code asked for more answers than the Answers box has. Count your `input()` calls. Then add one answer for each, one per line. |
| `eof-check` | `EOFError` during a Check | Your code asked for more answers than this Check gives. This task reads {count} answers. Count your `input()` calls. (With one answer: "This task reads 1 answer.") |
| `indent` | `IndentationError` | Line {line} starts with a space. Spaces at the start of a line mean something in Python. Delete them for now. |
| `curly` | `SyntaxError`: "invalid character" naming a curly quote (`“`, `”`, `‘`, or `’`), or "unterminated string literal" on a line that has one | Line {line} has a curly quote, which often comes from text pasted from a document. Python only reads straight quotes. Delete the quotes on that line and type them again in the editor. |
| `quote` | `SyntaxError`: "unterminated string literal" or "unterminated triple-quoted" | Line {line} has a quote that never closes. Text needs a quote at the start and at the end. |
| `paren` | `SyntaxError`: "was never closed" or "unmatched" | Line {line} has a parenthesis without a partner. Every `(` needs a `)` to close it. |
| `syntax` | Any other `SyntaxError` | Python can't read line {line}. Look there, and on the line above, for a missing quote, parenthesis, or comma. |
| `capital` | `NameError` for a name with a capital letter whose lowercase form is a public Python built-in (a name in `builtins` with no leading underscore), such as `Print` or `Input`. `{fix}` is that lowercase form. | Python doesn't know {name} on line {line}. Capitals matter in Python, so {name} and {fix} are different names. Use {fix}, all in lowercase. |
| `name` | Any other `NameError` | Python doesn't know the name {name} on line {line}. Check the spelling against the line where you made it. If {name} is meant to be text, put quotes around it. |
| `text-math` | `TypeError` with `'str' and 'str'`, or "can't multiply sequence by non-int of type 'str'" | Line {line} does math with text. `input()` always gives text. Use `int()` to turn it into a number first. |
| `mix` | `TypeError`: "can only concatenate str", or "unsupported operand" with `int` or `float` and `str` | Line {line} mixes text and a number. Use `str()` to turn a number into text, or `int()` to turn text into a number. |
| `int-blank` | `ValueError`: "invalid literal for int()" with an empty or all-space value | On line {line}, `int()` got an empty answer. Check the Answers box for a blank line. Each answer needs its own line. |
| `int-text` | `ValueError`: "invalid literal for int()" | On line {line}, `int()` got {value}. `int()` can only turn whole-number text, like "15", into a number. Check which answer this line reads. |
| `zero` | `ZeroDivisionError` | Line {line} divides by zero. Python can't do that. Check which answer this line uses, and try a different number. |
| `too-much` | Output limit reached (2,000 lines or 50,000 characters) | Your code printed a lot of text, so I stopped it. Look for a `print()` that runs over and over. |
| `debug-first` | Anything else | Here is Python's message. Try Debug First: 1. Read the last line of the error. 2. Go to the line number it names. 3. Check what changed since the code last worked. |
| `no-input` | Not an error: a Check set that didn't pass, ran with no error, and has answers, from code that never called `input()` | Your code never calls `input()`, so it can't read the answers. This Check gives your code different answers each time. Use `input()` to read each answer and save it in a variable. |

`text-math` covers `"3" * "4"`, which Chapter 1 scholars hit often after `input()`. `int-blank` splits a case out of `int-text`, so a blank answer doesn't read as "`int()` got ''". Only Run and Try can hit it, from an empty line in the Answers box, since no Check set has a blank answer.

`curly` comes before `quote`, so `print("Hi”)`, with one straight quote and one curly one, gets the curly line. `capital` covers built-in names only. A scholar's own variable with a stray capital, such as `Name` for `name`, gets the `name` line, which points to the line where the variable was made. `no-input` shows only on a Check that doesn't pass, so a correct program never sees it.

## 5. Progress

### 5.1 Chapter file

```json
{
  "id": "ch1",
  "number": 1,
  "title": "Open the Doors",
  "unit": "Unit 3",
  "intro": ["A storm knocked out the power on your block last night. ..."],
  "steps": [
    {
      "id": "l1", "kind": "lesson", "title": "Say it with print",
      "body": ["`print()` shows a line of text.", "A variable is a name that holds a value."],
      "example": { "code": ["place = \"the tech center\"", "print(\"The crew is at\", place)"], "answers": [] },
      "try_this": "Change `place` to your own words. Run it again."
    },
    {
      "id": "c1", "kind": "checkpoint", "title": "Sign the crew in",
      "story": ["The crew is waiting at the front door of the tech center. ..."],
      "story_passed": ["Everyone is signed in. ..."],
      "task": ["Ask for a crew member's name. ...", "Lines that start with `#` are notes for you. ...", "Your lines should look like the example run."],
      "starter": { "code": ["# Ask for the name and save it.", "name = input(\"Name: \")", "..."], "answers": ["Jordan"] },
      "example_run": [{ "prompt": "Name: ", "answer": "Jordan" }, { "out": "Crew member: Jordan" }, { "out": "Status: ready" }],
      "sets": [
        { "answers": ["Jordan"], "expected": ["Crew member: Jordan", "Status: ready"] },
        { "answers": ["Sam Lee"], "expected": ["Crew member: Sam Lee", "Status: ready"] }
      ],
      "hints": ["...", "...", "..."],
      "solution": { "code": ["..."], "notes": ["...", "..."] }
    }
  ],
  "journal": [{ "id": "j1", "prompt": "..." }, { "id": "j2", "prompt": "..." }],
  "outro": ["..."]
}
```

Code is stored as a list of lines so changes read clearly in a diff. Text in backticks shows as code on the page. The intro shows on the first lesson, and the outro on the chapter complete screen. A checkpoint's `story` shows above its task, and its `story_passed` in the Check result each time a Check passes. A checkpoint opens when every lesson before it in `steps` is done and the checkpoint before it is passed, so the step order alone decides what opens when. The journal opens when every step is done or passed.

Step ids never change once a chapter is live, since saved progress and save codes use them. The step row numbers lessons and checkpoints by their place in the chapter, not by id. So in Chapter 1, the numbers lesson kept the id `l3` when it moved to fourth place, and the joining text lesson, third in place, has the id `l4`.

### 5.2 Saved state

```json
{
  "format": 1,
  "theme": "system",
  "chapters": {
    "ch1": {
      "lessonsDone": ["l1", "l2", "l3", "l4"],
      "editors": { "l1": { "code": "...", "answers": "..." }, "c1": { "code": "...", "answers": "..." } },
      "checkpoints": {
        "c1": { "failedChecks": 1, "lastFailedHash": "9f2c41aa", "hintsOpened": 0, "solutionViewed": false, "passed": true, "points": 7 }
      },
      "journal": { "j1": "...", "j2": "..." }
    }
  }
}
```

`theme` is `system`, `light`, or `dark`. `points` is 0, 5, 7, or 10, and `lastFailedHash` is 8 hex characters or `null`. Storage and save codes accept only a state with this shape. Anything else starts empty. The `playtest` change kept this shape, and a free Check (R-41) leaves no trace in it, so progress saved before that change still loads (R-45).

A checkpoint's status comes from this record: Locked, Open, Earned (passed, solution not viewed), or Reviewed (passed after viewing the solution).

### 5.3 Points and rules in `progress.js`

| Result | Pioneer Points |
| --- | --- |
| Pass on the first Check | 10 |
| Pass on a later Check | 5 |
| Bonus: pass after a Check that didn't pass, with no hints opened | +2 |
| Worked solution viewed before passing | 0 |

```js
pointsFor(cp)          // cp.solutionViewed ? 0 : cp.failedChecks === 0 ? 10 : 5 + (cp.hintsOpened === 0 ? 2 : 0)
hintsOpen(cp)          // cp.failedChecks >= 1
solutionOpen(cp)       // cp.failedChecks >= 3
afterTry(cp)           // returns cp unchanged
isRepeat(cp, code)     // not passed, and the code matches the last Check that didn't pass
isFree(code, starter)  // nothing but comments, spaces, and blank lines, or the same as the starter after normalize
afterCheck(cp, passed, code)
  // already passed: unchanged
  // passed now: { ...cp, passed: true, points: pointsFor(cp) }
  // not passed, same code as the last failed Check: unchanged
  // not passed, changed code: { ...cp, failedChecks: cp.failedChecks + 1, lastFailedHash: hash(normalize(code)) }
openHint(cp)           // one more hint, if hints are open, the checkpoint hasn't passed, and hints are left
viewSolution(cp)       // records the view, if the solution is open and the checkpoint hasn't passed
```

`normalize(code)` removes spaces at the end of each line and drops blank lines. `hash` is the 32-bit FNV-1a in `hash.js`, shared with the save code, so the record stays short.

The page asks `isFree` before a Check runs. A free Check doesn't run the code and leaves the record as it was, so it never counts as an attempt, opens hints, or changes points. A comment line is one whose first character other than a space or a tab is `#`. How points work says: "A Check on an empty editor, or on starter code you haven't changed, doesn't count."

The page reads the checkpoint record after a Check finishes, not before it starts. Hints and the worked solution stay usable while a Check runs, and what the scholar opened then still counts. If the scholar moves to another step while a Check runs, the result is still saved, and the step row and points update. A Check that started before Start fresh or a save-code restore is dropped, so it can't write old progress into the new state.

Vitest cases:

| Path to passing | Points |
| --- | --- |
| Passes on the first Check | 10 |
| 1 Check not passed, no hints, then passes | 7 |
| 2 Checks not passed, 1 hint, then passes | 5 |
| 3 Checks not passed, solution viewed, then passes | 0, Reviewed |
| 3 Checks not passed, no hints, solution not viewed, then passes | 7 |
| Tries 20 times, then passes on the first Check | 10 |
| Passes, then Checks 5 more times | 10 in total |
| Checks the same code 4 times without passing, then fixes it and passes | 7 (the count is 1, and the solution stays locked) |
| Passes, restores a save code, Checks again | Unchanged |
| Checks an empty editor twice, then passes on the first Check with code | 10 |
| Checks code that is only comments, then passes | 10 |
| Checks the unchanged starter, then 1 Check not passed with no hints, then passes | 7 |

Before the solution opens, the page says so in plain words: "If you open the worked solution, this checkpoint is marked Reviewed and earns 0 Pioneer Points. You still finish it with a Check." with Open the solution and Keep working. The hint button doesn't warn about the +2 bonus. The rule is in "How points work," so scholars aren't steered away from hints in the moment.

### 5.4 Storage

- One key, `current.v1`. Writes wait half a second after the last change, and happen at once when the page is hidden or closed, and on the chapter complete screen.
- Every read and write sits in try/catch, including reading `window.localStorage` itself, which throws in some browsers. On the first failure, the game switches to memory and shows: "This browser can't save your progress. Use Copy my progress before you close the page."
- Start fresh removes every key that starts with `current.` and nothing else.

### 5.5 Save code

- Format: `CUR1.` + base64url of the UTF-8 JSON state (without the theme) + `.` + an 8-character FNV-1a checksum of the middle part. The periods don't appear in base64url, so they split cleanly.
- Decoding first removes all spaces and line breaks, since pasted text often wraps. It then checks the prefix, the checksum, the base64, the JSON, the format number, and the shape (section 5.2).
- If any check fails, nothing changes and the page says: "That save code didn't load. Copy the whole code, from CUR1 to the end, and paste it again."
- A restore keeps the device's own theme choice, then goes where Keep going would.
- A finished Chapter 1 makes a code of about 2 KB, which pastes fine into Google Classroom. The tests fail above 6 KB.

### 5.6 Progress summary

```
Current progress summary
Copied: 2027-01-12

Chapter 1: Open the Doors
Lessons: 4 of 4
Checkpoints passed: 3 of 3
  Sign the crew in: Earned, 10 points
  Post the jobs: Earned, 7 points
  Count the power: Reviewed, 0 points
Pioneer Points: 17

Crew journal
Think about a time today when your code didn't do what you wanted. What did you try first?
> I read the error and added the missing quote.
What did you already know that helped you today?
> ...

Save code (paste this into Current to keep going):
CUR1.eyJmb3JtYXQiOjEs...9f2c41aa
```

A checkpoint not yet passed shows its status with no points, such as `  Post the jobs: Open`. A blank journal answer shows as `> (left blank)`. There is no name in the summary. Scholars paste it from their own school account, which tells Jeff whose it is.

## 6. Screens and look

### 6.1 Screens

1. **Start screen.** A white panel in both modes, with the DPA wordmark at the top, "Current" in bold DPA Green, and one line about the game. First visit: Start and Use a save code. With saved progress: "This Chromebook has saved progress: Chapter 1, 2 of 3 checkpoints, 17 Pioneer Points. Is this yours?" with Keep going, Start fresh, and Use a save code. Keep going opens the first lesson not done or checkpoint not passed, or else the journal.
2. **Chapter screen,** in lesson view or checkpoint view (layout below).
3. **Crew journal.** A note that answers save as the scholar types and can be left blank, the two prompts with text boxes, then Finish chapter.
4. **Chapter complete.** "Chapter 1 complete," the points earned, the outro text, and a large Copy my progress button with a note to paste it where the teacher collects work.
5. **In-page dialogs,** built with `<dialog>`: More (Use a save code, Start fresh, the theme toggle, How points work, and Close), How points work, Open the worked solution, Start fresh, Use a save code (which asks before replacing saved progress), and Copy my progress when the clipboard is blocked. Never `alert`, `confirm`, or `prompt`.

After Copy my progress works, a short status line says "Copied. Paste it where your teacher collects work." If storage is blocked, the storage note sits in a gold band at the top of every screen.

Chapter screen at 1366 by 768, checkpoint view:

```
+------------------------------------------------------------------------------------+
| Current  /Chapter 1: Open the Doors/ [Pioneer Points 17] [Copy my progress] [More] |
+------------------------------------------------------------------------------------+
| L1 Done-L2 Done-C1 Open-L3 Open-C2 Locked-L4 Open-C3 Locked-Journal Locked         |
+-----------------------------------+------------------------------------------------+
| Checkpoint 1: Sign the crew in    | main.py                                        |
|                                   | +--+-----------------------------------------+ |
| The crew is waiting at the front  | | 1| # Ask for the name and save it.         | |
| door of the tech center. Before   | | 2| name = input("Name: ")                  | |
| anyone goes in, each person signs | | 3| # Print the crew member line.           | |
| in on the old laptop.             | | 4| Print("Crew member:", name)             | |
|                                   | | 5| # Print the status line.                | |
| Ask for a crew member's name.     | | 6|                                         | |
| Print Crew member: and the name.  | +--+-----------------------------------------+ |
| Then print Status: ready.         | To leave the editor, press Esc, then Tab.      |
| Lines that start with # are notes | Answers, one per line                          |
| for you. Python skips them.       | +--------------------------------------------+ |
|                                   | | Jordan                                     | |
| Example run                       | +--------------------------------------------+ |
| +-------------------------------+ | [ Try ]  [ Check ]  Ctrl+Enter runs Try.       |
| | Name: Jordan                  | | Output  From Try. Try never counts as a Check. |
| | Crew member: Jordan           | | +--------------------------------------------+ |
| | Status: ready                 | | | Name: Jordan                               | |
| +-------------------------------+ | +--------------------------------------------+ |
|                                   | Keeper: Python doesn't know Print on line 4.   |
| Hints                             | Capitals matter in Python, so Print and ...    |
| [Show a hint (1 of 3)]            | main.py, line 4                                |
| [See the worked solution]         |                                                |
| How points work                   |                                                |
+-----------------------------------+------------------------------------------------+
```

The header is a navy bar with "Current," the chapter title in a DPA Green block, the points in a gold chip, Copy my progress, and More. The step row runs across the page under the header as eight stops, in chapter order: Lesson 1, Lesson 2, Checkpoint 1, Lesson 3, Checkpoint 2, Lesson 4, Checkpoint 3, and Crew journal. Each stop names its step in full ("Lesson 1," "Checkpoint 1," "Crew journal") and its state in words, never by color alone, with the points for a passed checkpoint. A line joins the stops. It is solid up to the current step and dashed after it. Locked stops can't be opened.

The lesson view uses the same frame. The left side holds the lesson heading, the chapter intro on the first lesson, the lesson text, and "Try this." The right side has the editor, Answers, Run, Reset example, a note that Ctrl+Enter runs the example, Next, the output, and Keeper.

In the checkpoint view, the left side holds the story line, the task, and the example run, and under it the hints panel: a note that hints show up after a Check that doesn't pass, the hints opened so far, the hint button, the worked solution button, the read-only solution once opened, and How points work. The right side holds the editor, Answers, Try and Check (both primary buttons), the Check result, the output, and Keeper. The output says where it came from: "From Try. Try never counts as a Check." or "From Check, answer set 2 of 3." If code printed nothing, it says "Your code ran. It printed nothing."

The Check result has a heading in words. "Check passed" shows the checkpoint's line or two on what changed in the center, then says the points earned, that the checkpoint is Reviewed, or that it already has its points, with Go to the next step. "Not yet" says which answer set didn't match, stopped with an error, or ran too long, and notes when the code is the same as the last Check. When the code never called `input()`, Keeper says so. For a set that didn't match, it lists the answers it used, the lines the Check looks for, and the lines the code printed, then the first line it couldn't find, and the near-match view with a `^` under the first character that differs.

A Check on an empty editor or on the unchanged starter doesn't run. Its result is headed "Nothing to check yet" and says "Add your own code first, then press Check. This Check didn't count, so your points stay the same." The output and Keeper stay as they were.

The look follows mockup A, `docs/mockups/mockup-a-route.html`. The mockup's step row has seven stops and the game's has eight, so each stop is narrower, and the game adds the story line above the task. Apart from those, the checkpoint screen at 1366 by 768 matches the mockup closely, and `e2e/access.spec.js` checks the match.

At 900 CSS pixels wide or less (a 1366 screen at 150% zoom or more), the page becomes one column: task, then the code side, then hints. The step row wraps into a grid without the joining line, the header wraps to two rows, and the banner shortens to "Chapter 1."

### 6.2 Colors

Every pairing below was checked for contrast. Text needs 4.5:1 and control edges need 3:1. The colors live only in the tokens at the top of `current.css`.

| Token | Light | Dark | Use and contrast |
| --- | --- | --- | --- |
| page | `#F4F4F4` | `#243247` | Page background |
| panel | `#FFFFFF` | `#2E3E57` | Panels and cards |
| ink | `#243247` | `#FFFFFF` | Text: 13.0:1 on white, 11.8:1 on `#F4F4F4`; 10.8:1 on `#2E3E57` |
| panel edge | `#D9D9D9` | none | 1px on all four sides of light panels, for shape only |
| field edge | `#243247` | `#D9D9D9` | Editor, Answers box, secondary buttons: 13.0:1 on white; 7.7:1 on `#2E3E57` |
| primary | `#377421` fill, white text | same, plus a 1px `#D9D9D9` edge | Run, Try, Check, Next: white on green is 5.7:1. Green on dark navy is only 2.3:1, so dark mode adds the grey edge. |
| link | `#377421`, underlined | `#FFD966`, underlined | 5.7:1 on white; 7.9:1 on `#2E3E57`. Gold text appears only on navy. |
| accent | `#FFD966` fill, navy text | same | Points chip, the Keeper label, the storage note, and the current step: 9.5:1 |
| focus | `#243247` | `#FFD966` | 3px outline, 2px offset: 13.0:1 on white; 7.9:1 on `#2E3E57`. Gold in the navy header in both modes. |
| editor | `#FFFFFF` with ink | `#243247` with white | 13.0:1 |
| output | `#243247`, white text, answers in bold gold | same | Reads like a terminal in both modes: 13.0:1 and 9.5:1 |
| Keeper box | `#D9D9D9`, navy text | `#2E3E57`, white text | 9.2:1 and 10.8:1 |
| Earned stop | `#377421`, white text | same | 5.7:1 |
| Reviewed stop | `#D9D9D9`, navy text | same | 9.2:1 |
| disabled button | `#D9D9D9`, navy text | same | 9.2:1 |

There is no red anywhere. Errors and checks that don't pass use the same navy and grey as everything else, and a heading in words ("Not yet") says what happened. Dark mode never sets green text.

### 6.3 Type

| Role | Font | Size |
| --- | --- | --- |
| Product name "Current" | Arial bold. White in the navy header; DPA Green on the start screen. | 1.5rem in the header, 2.5rem on the start screen |
| Headings | Arial bold | 1.75rem for page headings, 1.375rem in dialogs, 1.125rem for sections |
| Body and labels | Arial | 1rem, line height 1.5 |
| Start screen tagline | Arial italic | 1rem |
| Code, output, numbers | JetBrains Mono, self-hosted | 0.9375rem, line height 1.5 |

Font stacks: `Arial, Arimo, "Liberation Sans", Helvetica, sans-serif` (ChromeOS shows Arimo, which has the same letter widths as Arial), and `"JetBrains Mono", Cousine, monospace`. Sizes use rem so zoom scales everything.

### 6.4 Shapes and components

- The header is the main banner: a navy bar with "Current" in white, the chapter title in a DPA Green block with an angled right edge, and the points in a gold chip. That angled edge is the page's one angled element.
- Panels are rectangles with a 6px corner radius, with no shadows, gradients, or borders on just one edge.
- Buttons are at least 44px tall with a 4px radius. A disabled button stays readable (grey fill, navy text) and says why in its label, such as "Python is loading." "How points work" looks like a text link but keeps a 44px click area.
- The editor is a `<textarea>` with a line number column beside it, since Debug First sends scholars to a line number. It shows at least 6 rows, plus one spare row under the last line. Spellcheck, autocorrect, and autocapitalize are off. Lines don't wrap, and the editor scrolls sideways inside itself. There's no syntax coloring, so no editor library is needed.
- The Answers box starts at 2 rows with no resize grip and adds a row for each answer past two, so no answer hides.
- The DPA wordmark on the start screen is `game/img/dpa-wordmark.png`, the black version from the school's website, since the panel is white in both modes.
- Inline `style` attributes aren't used, because the CSP blocks them. Styling goes through classes. Text always goes into the page as text, never as HTML.

### 6.5 Keyboard

- Tab order: header, step row, the task, editor, Answers, the run buttons, the Check result, output, Keeper, then hints.
- Each new screen moves focus to its heading. Opening a hint moves focus to that hint, and opening the solution moves focus to its heading.
- In the editor, Tab inserts four spaces and Shift+Tab removes up to four at the start of the line. Esc releases the editor, so the next Tab moves on. Chapter 1 needs no indentation, but later chapters do, so the engine handles it now.
- Ctrl+Enter (or Cmd+Enter) in the editor or the Answers box runs a lesson example or a Try. It never runs Check, so every Check is a deliberate choice.
- Dialogs use `<dialog>` with `showModal()`. Focus moves into the dialog, Esc closes it, and focus returns to the button that opened it.
- The output panel, the Check result, and the Keeper box are live regions. Screen reader support isn't tested, but semantic HTML costs nothing.

## 7. Chapter 1 content

The text lives in `game/chapters/chapter-1.json` and passes the text checks in R-38. This section mirrors it.

**Opening** (shown on Lesson 1): A storm knocked out the power on your block last night. The neighborhood tech center is dark, and people are waiting outside. The crew has a backup battery and one old laptop. Keeper, the voice of the crew, will help you. Your first job is to open the doors.

**Lessons:**

| Step | Title | The idea | Example | Try this |
| --- | --- | --- | --- | --- |
| L1 | Say it with print | `print()` shows a line of text. A variable is a name that holds a value. | `place = "the tech center"`<br>`print("The crew is at", place)` | Change `place` to your own words. Run it again. |
| L2 | Ask with input | `input()` asks a question and waits for an answer. The answer is always text. | `name = input("What is your name? ")`<br>`print("Welcome to the crew,", name)`<br>Answers: `Jordan` | Change the answer in the Answers box. Run it again. |
| L3 | Join text with + | `+` joins pieces of text into one piece. It adds no spaces. Put the spaces you want inside the quotes. | `room = input("Which room? ")`<br>`print("The " + room + " is dark.")`<br>Answers: `computer lab` | In line 2, delete the space after `The`. Run it, and look at the output. Then put the space back. |
| L4 | Text and numbers | `int()` turns text into a number. `str()` turns a number into text. Math works on numbers. | `rooms = int(input("How many rooms? "))`<br>`lights = rooms * 4`<br>`print("Lights to check: " + str(lights))`<br>Answers: `3` | Take out `str(` and its `)`. Run it, and read what Keeper says. Then put it back. |

The steps run L1, L2, C1, L3, C2, L4, C3, then the crew journal. Saved progress uses step ids, so L3 has the id `l4`, and L4 keeps `l3`, the id it had before it moved (section 5.1).

L3's "Try this" shows the space that `+` leaves out, just before C2 needs it. L4's "Try this" shows scholars a Keeper message on purpose, in a lesson, where nothing counts.

**Checkpoints.** Each opens with a story line above the task and starts with its starter code, with the first set's answers in the Answers box. Each task ends with "Your lines should look like the example run." No lesson teaches `#`, so C1's task also says "Lines that start with `#` are notes for you. Python skips them."

| Step | Title | Task | Example run prompts | Answer sets and expected lines |
| --- | --- | --- | --- | --- |
| C1 | Sign the crew in | Ask for a crew member's name. Print `Crew member:` and the name. Then print `Status: ready`. Lines that start with `#` are notes for you. Python skips them. | `Name: ` | `Jordan` gives `Crew member: Jordan`, `Status: ready`<br>`Sam Lee` gives `Crew member: Sam Lee`, `Status: ready`<br>`Ana` gives `Crew member: Ana`, `Status: ready` |
| C2 | Post the jobs | Ask for a name, then a job. Print one line, like `Jordan is on wiring.` | `Name: `, `Job: ` | `Jordan`, `wiring` gives `Jordan is on wiring.`<br>`Sam`, `the radio` gives `Sam is on the radio.`<br>`Ana`, `snacks` gives `Ana is on snacks.` |
| C3 | Count the power | Ask how many rooms there are. Then ask how many lights are in each room. Print the lights to check. Each light needs 2 batteries. Print the batteries needed too. | `How many rooms? `, `Lights in each room? ` | `3`, `4` gives `Lights to check: 12`, `Batteries needed: 24`<br>`5`, `2` gives `Lights to check: 10`, `Batteries needed: 20`<br>`1`, `6` gives `Lights to check: 6`, `Batteries needed: 12` |

**Story lines and starters.** The help fades: C1's starter has notes and the line that reads the name, C2's has notes only, and C3's is empty. No starter passes a Check as it is.

| Step | Opens with | When a Check passes | Starter code |
| --- | --- | --- | --- |
| C1 | The crew is waiting at the front door of the tech center. Before anyone goes in, each person signs in on the old laptop. | Everyone is signed in. The front door unlocks, and the crew steps inside with flashlights. | `# Ask for the name and save it.`<br>`name = input("Name: ")`<br>`# Print the crew member line.`<br>(empty line)<br>`# Print the status line.`<br>(empty line) |
| C2 | The center is dark, and there is a lot to fix. The crew needs a job list, so each person knows where to start. | The job list is up on the laptop screen. The crew splits up, and the wiring work begins. | `# Ask for a name.`<br>`# Ask for a job.`<br>`# Print one line with the name and the job.` |
| C3 | The crew found a box of batteries for the room lights. Before they hand them out, they need to know how many. | The lights come on, room by room. The crew opens the doors, and the people waiting outside come in. | Empty |

**Hints and worked solutions.** Each checkpoint has three hints, from a nudge to a near-answer, and a worked solution with two notes.

**C1, Sign the crew in**

Hints:

1. Line 2 already asks for the name and saves it in `name`. Use `name` in your first `print()` line.
2. Your code needs two `print()` lines. The first one shows the name. The second one always shows `Status: ready`.
3. A comma in `print()` puts one space between the parts. So `print("Crew member:", name)` shows `Crew member: Jordan`.

Worked solution:

```python
name = input("Name: ")
print("Crew member:", name)
print("Status: ready")
```

Notes:

1. Line 1 asks for the name and saves the answer in `name`.
2. The comma in line 2 adds the space after the colon.

**C2, Post the jobs**

Hints:

1. Use two `input()` lines. Save the name in one variable and the job in another.
2. The line ends with a period, right after the job. A comma in `print()` would put a space before it.
3. Use `+` to join text with no space added, like `print(name + " is on " + job + ".")`.

Worked solution:

```python
name = input("Name: ")
job = input("Job: ")
print(name + " is on " + job + ".")
```

Notes:

1. `+` joins text just as it is, so the spaces go inside the quotes.
2. The period comes right after `job`, with no space before it.

L3 shows that `+` adds no space, just before C2. C2 is where scholars use it, since a comma would put a space before the period. A line like `Jordan is on wiring .` gets the near-match pointer from R-13, aimed at the space before the period.

**C3, Count the power**

Hints:

1. `input()` gives you text. Put `int()` around `input()` to get a number.
2. Lights to check is the rooms times the lights in each room. Batteries needed is that number times 2.
3. To print text and a number on one line, use a comma, like `print("Lights to check:", lights)`.

Worked solution:

```python
rooms = int(input("How many rooms? "))
per_room = int(input("Lights in each room? "))
lights = rooms * per_room
print("Lights to check:", lights)
print("Batteries needed:", lights * 2)
```

Notes:

1. `int()` turns each answer into a number, so the math works.
2. A comma in `print()` can show text and a number on one line.

**Journal prompts:**

1. Think about a time today when your code didn't do what you wanted. What did you try first?
2. What did you already know that helped you today?

**Closing:** The doors are open, and the crew knows what to fix next. Next time, you head out on the bus route.

## 8. Hosting and headers

`vercel.json`:

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Content-Security-Policy", "value": "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" },
        { "key": "Referrer-Policy", "value": "no-referrer" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" }
      ]
    },
    { "source": "/pyodide/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] }
  ]
}
```

- Pyodide 0.26.4 loads in a module worker under this CSP, with `'wasm-unsafe-eval'` and no `'unsafe-eval'`.
- Pyodide sits under a versioned path, `/pyodide/0.26.4/`, so it can be cached for a year and an upgrade gets a new path. Python starts loading the moment the page opens.
- `npm run build` copies `game/` to `dist/` and prints a size report. The build is about 13.6 MB raw and 5.7 MB gzipped, almost all of it Pyodide.
- `scripts/serve.mjs` serves `dist/` locally with the headers from `vercel.json`, `.wasm` as `application/wasm`, and only GET and HEAD. Playwright tests the built game through it. `npm run dev` uses Vite, which doesn't send the headers.
- The Vercel project has the Toolbar, Analytics, and Speed Insights turned off. The Toolbar loads scripts from Vercel's own domains on preview links, which would break INT-07 and log CSP errors.
- If Render hosts the game, it sends the same headers as `vercel.json`.

## 9. Tests by success criterion

`npm test` runs pytest, Vitest, and Playwright, keeps going after a runner fails, and ends with a pass or FAIL line for each. Playwright runs in the installed Google Chrome against `dist/` with the real headers, and `BASE_URL` points the same tests at a deployed preview. The shared fixture in `e2e/fixtures.js` fails any test that logs a console error or makes a request that leaves the site or isn't a GET, including from inside the worker. Each test starts with clean storage, and tests use no real scholar data.

`npm run check` runs Prettier, ESLint, tsc, ruff format, ruff check, ty, and gitleaks before `npm test`, and fails if any of them fails. `docs/TECH_STACK.md` says what each one checks. `npm test` also fails under 80% unit test coverage: pytest's line and branch coverage of `checker.py`, and Vitest's coverage of `game/js` and `game/worker`, leaving out `app.js`, `dom.js`, `editor.js`, `runner.js`, and the worker, which run only in the page and which the Playwright tests cover.

Hooks run the checks without being asked. A git pre-commit hook (lefthook), installed by `npm install`, formats the staged files and runs the lint, type, and secret checks, but not the tests. Claude Code hooks run `npm run check:quick` when Claude finishes a turn and keep Claude from editing `.env` files. `tests/hooks/` tests the Claude Code hooks, and `docs/TECH_STACK.md` has the details.

Two Claude Code subagents in `.claude/agents/` run on Sonnet. `reviewer` reviews a branch against `docs/REVIEW.md` and reports its findings by severity, and a hook keeps its shell commands to ones that read. `ui-check` opens each screen in section 6.1 in Chrome through a Playwright MCP server of its own, in light and dark mode, saves a screenshot of each in `.playwright-mcp/`, which git ignores, and reports what's broken or off-brand against the `brand` skill and this spec. It has no shell and no tool that edits a file. One hook keeps it to the browser tools its agent file lists, and another keeps every file its browser writes in `.playwright-mcp/`.

CI runs on every push to any branch (`.github/workflows/ci.yml`). gitleaks scans the git history first, then `npm run check:quick` runs: every check, pytest, and Vitest. CI leaves out the Playwright tests, which run only in a local `npm run check` or `npm test`.

| Criterion | Automated | Manual (not done yet) |
| --- | --- | --- |
| INT-01 | `e2e/load.spec.js`: Pyodide loads from the site under the CSP, run buttons wait for it, and lesson 1's example becomes ready with no sign-in, with the local time logged. The size report from `npm run build`. | A timed cold load on a school Chromebook over school wifi (R-03). 10 or more Chromebooks at once, timing the slowest. The oldest Chrome in the fleet. |
| INT-02 | `e2e/timeout.spec.js`: `while True: pass` through Try and through Check stops within 5 seconds, typing and Tab work during the run, and the next run works after the restart. `tests/js/keeper.test.js`: the timeout line. | The restart time after a timeout on an older Chromebook. |
| INT-03 | pytest: `tests/checker/test_run.py`, `test_match.py` (the cases in 4.3, any prompt wording, hard-coded output), and `tests/content/test_chapter_data.py` (sets differ, reference solutions pass, no starter passes). `e2e/checkpoint.spec.js`, including the `no-input` line and the story lines. | |
| INT-04 | pytest: `tests/checker/test_errors.py`, with real programs from `tests/fixtures/error-programs.json` for every rule, `capital` and `curly` included, rule order, and Debug First, and `tests/content/test_text_rules.py`. Vitest: `keeper.test.js`, and `pyodide-parity.test.js`, which runs every error program inside Pyodide 0.26.4. `e2e/running.spec.js`. | Jeff reads every Keeper line. |
| INT-05 | Vitest: `progress.test.js` (the paths in 5.3, unlocking, Try, repeat Checks, free Checks) and `engine.test.js`. `e2e/checkpoint.spec.js`, including a hint or the solution opened while a Check runs, and a free Check on an empty editor or the unchanged starter. | |
| INT-06 | Vitest: `storage.test.js`, `savecode.test.js`, `summary.test.js`, including a saved state and a save code from the three-lesson Chapter 1 (R-45). `e2e/saving.spec.js`: refresh, journal, the clipboard and its fallback, a restore in a fresh browser profile, Start fresh, blocked storage, the start screen, and Start fresh or a restore during a Check. | A restore on a second Chromebook. |
| INT-07 | The request guard in every Playwright test. `e2e/network.spec.js`: the headers, caching, and the `.wasm` type. | |
| INT-08 | The console guard in every Playwright test. | A full run on a school Chromebook with the console open. The playtest. |
| INT-09 | `e2e/access.spec.js`: keyboard-only Checkpoint 1, from the start screen through filling in the starter, Ctrl+Enter, dialog focus, axe AA contrast on 17 screens and dialogs in both modes (a passing Check with its center line and a free Check among them), 683 by 384 with one column and the step row as a grid, the theme, and the match with mockup A, including the eight stops on one row at 1366 by 768. | A look at 200% zoom on a Chromebook. |

Also: `e2e/lessons.spec.js` covers R-08 and R-09, `tests/content/test_unit3_only.py` covers R-39, including what each checkpoint and lesson example may use, and `e2e/dev.spec.js` checks that `npm run dev` reaches the start screen with Python ready.

**Playtest notes** go in `docs/playtests/YYYY-MM-DD-chapter-1.md`. Each lists the date, grade levels, number of scholars, minutes to finish (fastest and slowest), where scholars got stuck, quotes with no names, and the changes made.

## 10. Open questions and known gaps

- **Live on Vercel, with checks left.** The game is at https://current-omega-beige.vercel.app/, built with the Framework Preset Other, `npm run build`, and the output folder `dist`. On 2026-12-21 every response, the 404 included, sent the headers in section 8, `.wasm` files came as `application/wasm` with Brotli compression and a year's `immutable` caching, a signed-out visitor got no Vercel scripts, and all the Playwright tests passed against the site with `BASE_URL`. Still to do: open the site on a school Chromebook on the school network, and if Vercel is blocked, move the game to Render, which has no config yet. Confirm in the Vercel dashboard that the Toolbar, Analytics, and Speed Insights are off, and check that Vercel's Hobby terms cover a free classroom game.
- **Not checked on school Chromebooks yet.** The timed cold load (R-03). A class of 25 to 30 Chromebooks pulling Pyodide over one wifi network at once. The oldest Chrome version in the fleet, since Pyodide needs a fairly recent one; ask IT. The restart time after a timeout on an older Chromebook (240 to 790 ms locally). A restore on a second Chromebook, a look at 200% zoom, a full run with the console open, and the playtest (R-40), planned for January 2027.
- **Chromebook sign-in.** Do scholars sign in to Chromebooks with their own school accounts, and do the Chromebooks erase data at sign-out? Ask IT. The design works either way, but the answer decides whether the save code is the only way to continue from one class to the next.
- **Lesson order and starters.** Before the playtest, Chapter 1 moved from all its lessons first to lessons and checkpoints taking turns, with starters that fade and story lines at each checkpoint (the `playtest` change). The playtest notes will show whether these work, and whether four lessons still fit one class period.
- **Waiting for the playtest.** A picture of the center that lights up, which section 1.6 rules out for now, and a button that puts a checkpoint's starter back.
- **Brand.** The hex values are estimates from slides. Check them against the DPA brand file before the site is public.
- **Content sign-off.** `docs/STATUS.md` records no sign-off yet from Jeff on the Chapter 1 text (section 7), the Keeper lines (section 4.4), or the `ui.json` labels. That includes the `playtest` change's new text: the story lines, Lesson 3, the starters and their notes, C1's first hint, the `capital`, `curly`, and `no-input` Keeper lines, and the free Check note.
- **Story doc.** `docs/TECH_STACK.md` names `Current_Design.md` for the story and chapter map, but it isn't in the repo.
