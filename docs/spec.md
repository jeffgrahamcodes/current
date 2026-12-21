# Spec: Current, version 1

Status: Draft v0.3, 2026-12-21. Decisions 1 to 6 and notes 14 and 15 were settled with Jeff on 2026-12-21 and are recorded in `docs/intent.md`. The plan review on 2026-12-21 changed R-20 and R-38, reworded the `too-much` Keeper line, added `int-blank`, and added draft hints and solutions for C1 and C2 (section 7). Serves INT-01 to INT-09 in `docs/intent.md`. The look and tone follow the `brand` skill (`.claude/skills/brand/SKILL.md`). The stack follows `docs/TECH_STACK.md`, with the changes listed in concern 16.

## Concerns

Read these first. Items 1 to 6, 14, and 15 are settled. The rest are risks to check before January and doc fixes still to make.

### Decisions (settled 2026-12-21)

1. **Output matching: extra lines allowed.** Check passes when the expected lines appear among the printed lines, in order. A scholar who asks a question with `print()` before calling `input()` still passes. A program could pass by printing the expected lines for every answer set, but only a scholar who already knew all the sets could write it, so the risk is small.

2. **Repeat Checks don't count.** A Check on code unchanged since the last Check that didn't pass shows the same result with a note and doesn't add to the count. Spaces at the end of a line and blank lines don't count as changes.

3. **After the worked solution, the scholar still passes a Check.** The solution shows in a read-only panel. Passing marks the checkpoint Reviewed and opens the next one.

4. **Lessons first.** Chapter 1 runs its three lessons, then its three checkpoints. Ask the playtest scholars how that felt.

5. **Shared Chromebooks: ask IT.** Keep the start screen that shows what's saved (never journal text) and asks "Is this yours?" with Keep going, Start fresh, and Use a save code, plus Copy my progress in the header and at the chapter end. Ask IT whether scholars sign in with their own accounts and whether Chromebooks erase data at sign-out. This is an open question in the intent.

6. **Save codes: checksum only.** Pioneer Points are for motivation only, so a save code carries a checksum to catch a cut-off paste and doesn't need to be tamper-proof.

### Risks to check before January

7. **Load time with a full class.** INT-01 measures one Chromebook with nothing cached. In class, 25 to 30 Chromebooks pull Pyodide (roughly 10 MB or more before compression, each) at the same moment over one wifi network. The design compresses the files, caches Pyodide for a year under a versioned path, and starts loading Python the moment the page opens. **Add a test:** once a build with Pyodide is deployed, open it on 10 or more Chromebooks at once and time the slowest.

8. **Vercel preview links add outside scripts.** By default, Vercel adds its toolbar to preview deployments, loaded from Vercel's own domains. That breaks INT-07 on the preview links you use to review chapters, and the CSP will block it and log console errors, which INT-08 doesn't allow. Turn off the Vercel Toolbar for the project, and leave Vercel Analytics and Speed Insights off.

9. **Pyodide under a strict CSP.** The tech stack allows `'wasm-unsafe-eval'` but not `'unsafe-eval'`. Confirm Pyodide 0.26.4 loads in a worker under that policy before building on it. The first worker test will show it.

10. **Older Chromebooks.** Chromebooks past their update end date run an older Chrome, and Pyodide needs a fairly recent one. Ask IT for the oldest Chrome version in the fleet and test on it.

11. **Schedule.** Few school days remain before a January playtest. The host test (Vercel or Render), the class-size load test, and the playtest all need school days and the school network. Run the host test on the first day back, since the deploy setup depends on which host passes.

12. **Brand.** The brand lives in the `brand` skill, and `docs/BRAND.md` points to it. Three gaps came up. (a) The hex values are estimates from slides, and a public site counts as published, so check them against the DPA brand file. (b) DPA Green on the dark-mode navy is 2.3:1, below AA, so in dark mode green appears only as a fill behind white text, never as text (section 6.2). (c) The DPA wordmark file isn't in the repo, and the brand doesn't allow it on navy, so it appears only on the start screen, inside a white panel.

13. **Story text.** `docs/TECH_STACK.md` names `Current_Design.md` for the story and chapter map, but it isn't in the repo, the vault, or Notion. The tech stack also mentions a prototype that lives only as an artifact page. Chapter 1 content in section 7 is a draft for you to rewrite or approve. Point me to the story doc or the prototype if either has text you want kept.

### Smaller notes

14. **Time limit: 4.5 seconds (settled).** The game stops code 4.5 seconds after it starts, which leaves room for timer delay inside the 5 seconds in INT-02. Keeper says "about 5 seconds."

15. **ZeroDivisionError: Keeper line added (settled).** It's on Keeper's list in the intent now, with its rule in section 4.4.

16. **Changes to `docs/TECH_STACK.md`,** to make after you approve this spec:
    - The tech stack lists the worker timeout under pytest. The timeout lives in JavaScript, so its test moves to Playwright.
    - Pin uv's Python to 3.12, so pytest sees the same error messages as Pyodide 0.26.4, which runs Python 3.12.
    - Keep one JSON file per chapter (lessons, checkpoints, test sets, hints), instead of putting test sets in `checker/`.
    - Add `game/pyodide/` to `.gitignore`.
    - `npm test` runs pytest through `uv run pytest`.

## 1. Scope

Version 1 is the chapter engine plus Chapter 1, "Open the Doors" (Unit 3), as static files with no server code. It is done when Chapter 1 meets INT-01 to INT-09 on a school Chromebook.

**In:** a start screen, the chapter engine reading chapter files, 3 lessons, 3 checkpoints with Try and Check, Keeper, hints, the worked solution, Pioneer Points, the crew journal, saving to the browser, save codes, Copy my progress, Start fresh, light and dark mode, keyboard use, and a deploy to Vercel or Render.

**Out** (from the intent): accounts, leaderboards or comparisons, an AI chatbot, graphics beyond text and simple layout, automatic grades, a gradebook link, offline play, tested screen reader support, languages other than English, a teacher dashboard, and Chapters 2 to 7.

## 2. Requirements

Each requirement names the success criterion it serves and how it is tested. "Intent" means it comes from the intent text but not from a numbered criterion. "Added" means this spec adds it.

### 2.1 Loading

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-01 | The page opens from a link with no install and no sign-in. Python starts loading in a worker as soon as the page opens. | INT-01 | Playwright |
| R-02 | Until Python is ready, run buttons are disabled and read "Python is loading." Lesson text is readable while it loads. | INT-01 | Playwright |
| R-03 | On a school Chromebook on the school network, with nothing cached, the first lesson example is ready to run within 20 seconds of opening the link. | INT-01 | Manual, timed, recorded in `docs/playtests/` |

### 2.2 Running code

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-04 | All student code runs in a Web Worker, never on the page's main thread. | INT-02 | Playwright |
| R-05 | A run (a lesson Run, a Try, or a whole Check) stops 4.5 seconds after the code starts. The worker is ended and a new one starts. Keeper shows the timeout line. The page responds to typing and Tab during the run. | INT-02 | Playwright |
| R-06 | Lesson Run and Try use the Answers box, one answer per line. The output panel shows each `input()` prompt with its answer, and the printed lines, in the order they happened. | Intent | pytest, Playwright |
| R-07 | Output stops at 2,000 lines or 50,000 characters, with a Keeper line, so a runaway `print()` can't freeze the page. | Added | pytest, Playwright |

### 2.3 Lessons

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-08 | A lesson explains one idea and has one example the scholar can change and run. Output or the error appears right under it. Reset example restores the original. | Intent | Playwright |
| R-09 | The first time through, a checkpoint opens only after every lesson before it is done. A lesson is done when the scholar moves past its end with Next. After all lessons in a chapter are done, they can be skipped. | Intent | Vitest, Playwright |

### 2.4 Checkpoints

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-10 | Try runs the code with the Answers box. It never counts as an attempt and never changes points, hints, or the solution. | INT-05 | Vitest, Playwright |
| R-11 | Check runs the code once for each scripted answer set (at least 2; Chapter 1 uses 3). It passes only if, for every set, the expected lines appear among the printed lines in the same order. Extra printed lines are allowed. Trailing spaces are removed from each line and blank lines are dropped before comparing. Capitals, punctuation, and spaces inside or at the start of a line count. Prompt text is never compared. | INT-03 | pytest |
| R-12 | Every set in a checkpoint has different expected output, so hard-coded output can't pass. The reference solution passes every set. Both are checked against the chapter file. | INT-03 | pytest |
| R-13 | A Check that doesn't pass shows the first set that differs: the answers it used, the expected lines, the scholar's lines, and the first expected line it couldn't find. If a printed line matches that line apart from capitals, spaces, or punctuation, the view points to the first character that differs. If the code hit an error, Keeper explains it. | Intent | Playwright |
| R-14 | Answers a program doesn't read are ignored. Asking for more answers than a set has gives an EOFError and its Keeper line. | INT-03, INT-04 | pytest |
| R-15 | Checkpoints open in order. A checkpoint opens when the one before it is Earned or Reviewed. | Added | Vitest |

### 2.5 Keeper

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-16 | Each error on the intent's list shows its Keeper line, with the line number, and Python's own error line in small code text below it. | INT-04 | pytest, Playwright |
| R-17 | Any other error shows the Debug First checklist and the raw error. | INT-04 | pytest |
| R-18 | No Keeper line uses "wrong," "failed," shaming words, or exclamation marks. | INT-04 | pytest text check, your review |

### 2.6 Hints, solution, and points

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-19 | The hint button appears after the first Check that doesn't pass. Each click shows the next hint. No hint shows on its own. | INT-05 | Vitest, Playwright |
| R-20 | The worked solution button appears after three Checks that don't pass. Viewing it is recorded, and the checkpoint stays Open. The scholar still finishes with a passing Check, which marks the checkpoint Reviewed with 0 points. | INT-05 | Vitest |
| R-21 | Points are awarded once per checkpoint, on its first passing Check, by the table in the intent. Later Checks, replays, refreshes, and restores never award them again. | INT-05 | Vitest |
| R-22 | The header shows the total Pioneer Points. A "How points work" panel explains the table in scholar language. | Added | Playwright |
| R-41 | A Check on code unchanged since the last Check that didn't pass shows the same result with a note, and doesn't count as a failed Check. Spaces at the end of a line and blank lines don't count as changes. | INT-05 | Vitest |

### 2.7 Crew journal

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-23 | After the last checkpoint, the journal shows the chapter's two prompts. Answers save as the scholar types, may be left blank, and appear in the progress summary. | Intent, INT-06 | Vitest, Playwright |

### 2.8 Saving and sharing

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-24 | The code and Answers text in every editor, lesson progress, checkpoint records, points, journal entries, and the theme choice save to `localStorage` within a second of each change, and survive a refresh. | INT-06 | Playwright |
| R-25 | Copy my progress copies the summary (section 5.6). If the clipboard is blocked, the summary appears selected in a text box with "Press Ctrl+C to copy." | INT-06 | Vitest, Playwright |
| R-26 | Use a save code restores everything on another device. If the device already has progress, the page asks before replacing it. A code that doesn't decode changes nothing and shows a plain message. | INT-06 | Vitest, Playwright |
| R-27 | Start fresh asks first, then removes all Current data from the device and returns to the start screen. | INT-06 | Vitest, Playwright |
| R-28 | If storage is blocked, the game runs from memory and shows a note to copy progress before closing. | INT-06 | Vitest, Playwright |
| R-29 | Every visit opens on the start screen. If progress is saved, it shows the chapter, checkpoints, and points (not journal text) and asks "Is this yours?" | Added (concern 5) | Playwright |

### 2.9 Privacy and network

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-30 | Every request goes to the game's own site, including Pyodide, fonts, and the favicon. There are no analytics and no requests other than GET. | INT-07 | Playwright |
| R-31 | The site sends the CSP and headers in section 8. | INT-07 | Playwright |
| R-32 | The game never asks for a name or any personal detail. | INT-07 | Your review |

### 2.10 Access and look

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-33 | Every action works with a keyboard alone, with a visible focus ring. In the code editor, Tab indents, and Esc then Tab leaves. A note under the editor says so. | INT-09 | Playwright |
| R-34 | Text and controls meet WCAG AA contrast in light and dark mode. | INT-09 | Playwright with axe |
| R-35 | At 200% zoom on a 1366 by 768 screen, the page is one column with no sideways scrolling, except inside the editor and output. | INT-09 | Playwright |
| R-36 | The theme follows the system setting, with a light and dark toggle that is saved. | INT-09 | Playwright |

### 2.11 Content rules

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-37 | All scholar-facing text lives in data files (chapter files, `keeper.json`, `ui.json`), so it can be checked and edited without touching code. | INT-04, intent | Code review |
| R-38 | Scholar-facing text has no exclamation marks and no "wrong" or "failed," and sentences are 20 words or fewer. With code and `{placeholders}` removed, each block of 10 words or more scores grade 7 or below on Flesch-Kincaid. Story text avoids a blocklist of violence, crime, and police words. You review for real people, businesses, and tone, and read the shorter text the grade check skips. | INT-04, intent | pytest text check, your review |
| R-39 | Chapter 1 examples and solutions use only variables, `input`, `print`, `str`, `int`, and arithmetic. | Intent | pytest with Python's `ast` |

### 2.12 Release

| ID | Requirement | Serves | Tested by |
| --- | --- | --- | --- |
| R-40 | Before scholars use it, 3 to 5 scholars play Chapter 1 in class. Notes go in `docs/playtests/` with the date and grade levels and no names, and the changes are made. Someone plays Chapter 1 end to end on a school Chromebook with no console errors. | INT-08 | Manual, plus Playwright failing on console errors |

## 3. Architecture

```
 Browser tab (main thread)                         Web Worker
 +--------------------------------------+          +------------------------------+
 | index.html, css/, js/                |   run    | worker/python-worker.js      |
 |  app.js       screens and events     | -------> |  Pyodide 0.26.4 (Python 3.12)|
 |  engine.js    steps and unlocking    |          |  checker.py                  |
 |  progress.js  points, hints, states  | <------- |    run_student()             |
 |  runner.js    worker, 4.5 s timer   |  result  |    check_student()           |
 |  keeper.js    error to Keeper text   |          |    classify_error()          |
 |  editor.js    code editor            |          +------------------------------+
 |  storage.js   localStorage or memory |
 |  savecode.js  save code              |
 |  summary.js   progress summary       |
 +--------------------------------------+
        | fetch, same site only
        v
 chapters/index.json, chapters/chapter-1.json, text/keeper.json, text/ui.json
```

Plain JavaScript modules and no framework, as in the tech stack. The main thread never runs Python. `progress.js`, `savecode.js`, and `summary.js` are pure functions, so Vitest covers them without a browser.

### 3.1 Repo layout

```
game/
  index.html
  favicon.svg           white "C" on DPA Green
  css/current.css
  fonts/                JetBrains Mono woff2 and its OFL license (committed)
  js/                   the modules in the diagram above
  worker/python-worker.js
  checker/checker.py
  chapters/index.json   list of chapter files, in order
  chapters/chapter-1.json
  text/ui.json          button labels, notes, start screen text
  text/keeper.json      Keeper lines by rule
  pyodide/0.26.4/       copied from the npm package by a script, not committed
tests/
  checker/              pytest: matching, transcript, error rules
  content/              pytest: chapter data and text rules
  js/                   Vitest: progress, save code, storage, summary
e2e/                    Playwright
docs/playtests/         one note per playtest
pyproject.toml          pytest as a dev dependency, through uv
.python-version         3.12
package.json, vercel.json, render.yaml
```

Adding Chapter 2 means adding `chapter-2.json` and one line in `chapters/index.json`.

## 4. Design: running and checking code

### 4.1 Worker messages

Page to worker:

- `{type: "run", id, code, answers: ["Jordan"]}` for a lesson Run or a Try.
- `{type: "check", id, code, sets: [{answers, expected}, ...]}` for a Check.

Worker to page:

- `{type: "ready"}` once Pyodide and `checker.py` are loaded.
- `{type: "started", id}` just before the student code runs.
- `{type: "result", id, result}` when it finishes.

`runner.js` starts a 4,500 ms timer on `started`. If no result arrives in time, it calls `worker.terminate()`, shows Keeper's timeout line, and starts a new worker. Run buttons read "Python is restarting" until the new worker is ready. One run happens at a time. The timer covers a whole Check, across all its answer sets, so a Check never runs past the limit.

### 4.2 `checker.py`

```python
def run_student(code: str, answers_json: str) -> str: ...   # returns JSON
def check_student(code: str, sets_json: str) -> str: ...    # returns JSON
```

`run_student`:

1. Compile the code with the file name `main.py`, so line numbers match the editor.
2. Run it in a fresh namespace each time.
3. Replace `input()` with a function that takes the next answer, records the prompt and answer in the transcript, and raises `EOFError("EOF when reading a line")` when the answers run out. The prompt is never written to the printed lines.
4. Capture `print()` output. Text splits into lines at each newline. Text left without a newline when `input()` is called or the run ends counts as a line. Stop at 2,000 lines or 50,000 characters.
5. Return `{lines, transcript, error}`. `error` is `null`, or `{type, message, line, rule, detail, text}`. `line` comes from the last traceback frame in `main.py`. `text` is Python's own last error line, including any "Did you mean" suggestion.

`check_student` runs `run_student` for each set and compares, stopping at the first set that doesn't pass. It returns `{passed, sets: [{answers, expected, got, transcript, error, missing, near}]}`. `missing` is the first expected line not found in order. `near` is a printed line that matches it apart from capitals, spaces, or punctuation, with the first character that differs, or `null`.

Normalizing before comparing: drop lines that are empty or only spaces, then remove trailing spaces from each line. Nothing else changes.

Matching walks the printed lines once, from the top. Each expected line must appear somewhere after the one matched before it. Printed lines in between are skipped.

The test sets and solutions ship to the browser, so a scholar with developer tools could read them. Points aren't grades, so this is accepted.

### 4.3 Matching cases (pytest)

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

### 4.4 Error rules and Keeper lines

`classify_error()` checks the rules in order and uses the first match. Patterns are Python 3.12 messages. Each rule has a pytest case built from a real program. Keeper text lives in `text/keeper.json`, and `{line}`, `{name}`, `{value}`, and `{count}` are filled in from the error. These are drafts for your review.

| Rule | Matches | Keeper line (draft) |
| --- | --- | --- |
| `timeout` | No result 4.5 s after start (from `runner.js`) | I stopped your code after about 5 seconds. Code that runs this long often has a loop that never ends. Look for a loop and check how it stops. |
| `eof-try` | `EOFError` during a Run or Try | Your code asked for more answers than the Answers box has. Count your `input()` calls. Then add one answer for each, one per line. |
| `eof-check` | `EOFError` during a Check | Your code asked for more answers than this Check gives. This task reads {count} answers. Count your `input()` calls. |
| `indent` | `IndentationError` | Line {line} starts with a space. Spaces at the start of a line mean something in Python. Delete them for now. |
| `quote` | `SyntaxError`: "unterminated string literal" or "unterminated triple-quoted" | Line {line} has a quote that never closes. Text needs a quote at the start and at the end. |
| `paren` | `SyntaxError`: "was never closed" or "unmatched" | Line {line} has a parenthesis without a partner. Every ( needs a ) to close it. |
| `syntax` | Any other `SyntaxError` | Python can't read line {line}. Look there, and on the line above, for a missing quote, parenthesis, or comma. |
| `name` | `NameError` | Python doesn't know the name {name} on line {line}. Check the spelling against the line where you made it. If {name} is meant to be text, put quotes around it. |
| `text-math` | `TypeError` with `'str' and 'str'`, or "can't multiply sequence by non-int of type 'str'" | Line {line} does math with text. `input()` always gives text. Use `int()` to turn it into a number first. |
| `mix` | `TypeError`: "can only concatenate str", or "unsupported operand" with `int` or `float` and `str` | Line {line} mixes text and a number. Use `str()` to turn a number into text, or `int()` to turn text into a number. |
| `int-blank` | `ValueError`: "invalid literal for int()" with an empty or all-space value | On line {line}, `int()` got an empty answer. Check the Answers box for a blank line. Each answer needs its own line. |
| `int-text` | `ValueError`: "invalid literal for int()" | On line {line}, `int()` got {value}. `int()` can only turn whole-number text, like "15", into a number. Check which answer this line reads. |
| `zero` | `ZeroDivisionError` | Line {line} divides by zero. Python can't do that. Check which answer this line uses, and try a different number. |
| `too-much` | Output limit reached (2,000 lines or 50,000 characters) | Your code printed a lot of text, so I stopped it. Look for a `print()` that runs over and over. |
| `debug-first` | Anything else | Here is Python's message. Try Debug First: 1. Read the last line of the error. 2. Go to the line number it names. 3. Check what changed since the code last worked. |

`text-math` goes past the intent's list. It covers `"3" * "4"`, which Chapter 1 scholars will hit often after `input()`.

`int-blank` splits a case out of `int-text`, so a blank answer doesn't read as "`int()` got ''". Only Run and Try can hit it, from an empty line in the Answers box, since no Check set has a blank answer.

## 5. Design: progress

### 5.1 Chapter file

```json
{
  "id": "ch1",
  "number": 1,
  "title": "Open the Doors",
  "unit": "Unit 3",
  "intro": ["A storm knocked out the power on your block last night."],
  "steps": [
    {
      "id": "l1", "kind": "lesson", "title": "Say it with print",
      "body": ["print() shows a line of text."],
      "example": { "code": ["place = \"the tech center\"", "print(\"The crew is at\", place)"], "answers": [] },
      "try_this": "Change place to your own words. Run it again."
    },
    {
      "id": "c1", "kind": "checkpoint", "title": "Sign the crew in",
      "task": ["Ask for a crew member's name."],
      "starter": { "code": [], "answers": ["Jordan"] },
      "example_run": [{ "prompt": "Name: ", "answer": "Jordan" }, { "out": "Crew member: Jordan" }, { "out": "Status: ready" }],
      "sets": [
        { "answers": ["Jordan"], "expected": ["Crew member: Jordan", "Status: ready"] },
        { "answers": ["Sam Lee"], "expected": ["Crew member: Sam Lee", "Status: ready"] }
      ],
      "hints": ["...", "...", "..."],
      "solution": { "code": ["..."], "notes": ["..."] }
    }
  ],
  "journal": [{ "id": "j1", "prompt": "..." }, { "id": "j2", "prompt": "..." }],
  "outro": ["..."]
}
```

Code is stored as a list of lines so changes read clearly in a diff. A checkpoint opens when every lesson before it in `steps` is done and the checkpoint before it is passed, so the step order alone decides concern 4.

### 5.2 Saved state

```json
{
  "format": 1,
  "theme": "system",
  "chapters": {
    "ch1": {
      "lessonsDone": ["l1", "l2", "l3"],
      "editors": { "l1": { "code": "...", "answers": "..." }, "c1": { "code": "...", "answers": "..." } },
      "checkpoints": {
        "c1": { "failedChecks": 1, "lastFailedHash": "9f2c41aa", "hintsOpened": 0, "solutionViewed": false, "passed": true, "points": 7 }
      },
      "journal": { "j1": "...", "j2": "..." }
    }
  }
}
```

A checkpoint's status comes from this record: Locked, Open, Earned (passed, solution not viewed), or Reviewed (passed after viewing the solution).

### 5.3 Rules in `progress.js`

```js
pointsFor(cp)          // cp.solutionViewed ? 0 : cp.failedChecks === 0 ? 10 : 5 + (cp.hintsOpened === 0 ? 2 : 0)
hintsOpen(cp)          // cp.failedChecks >= 1
solutionOpen(cp)       // cp.failedChecks >= 3
afterTry(cp)           // returns cp unchanged
afterCheck(cp, passed, code)
  // already passed: unchanged
  // passed now: { ...cp, passed: true, points: pointsFor(cp) }
  // not passed, same code as the last failed Check: unchanged
  // not passed, changed code: { ...cp, failedChecks: cp.failedChecks + 1, lastFailedHash: hash(normalize(code)) }
```

`normalize(code)` removes spaces at the end of each line and drops blank lines. `hash` is the same FNV-1a function the save code uses, so the record stays short.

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

Before the solution opens, the page says so in plain words: "If you open the worked solution, this checkpoint is marked Reviewed and earns 0 Pioneer Points. You still finish it with a Check." with Open the solution and Keep working. The hint button doesn't warn about the +2 bonus. The rule is in "How points work," so scholars aren't steered away from hints in the moment.

### 5.4 Storage

- One key, `current.v1`. Writes wait half a second after the last change.
- Every read and write sits in try/catch. On the first failure, the game switches to memory and shows: "This browser can't save your progress. Use Copy my progress before you close the page."
- Start fresh removes every key that starts with `current.`.

### 5.5 Save code

- Format: `CUR1.` + base64url of the UTF-8 JSON state (without the theme) + `.` + an 8-character FNV-1a checksum of the middle part. The periods don't appear in base64url, so they split cleanly.
- Decoding first removes all spaces and line breaks, since pasted text often wraps. It then checks the prefix, the checksum, the JSON, the format number, and the shape.
- If any check fails, nothing changes and the page says: "That save code didn't load. Copy the whole code, from CUR1 to the end, and paste it again."
- A finished Chapter 1 makes a code of about 3 to 5 KB, which pastes fine into Google Classroom.

### 5.6 Progress summary

```
Current progress summary
Copied: 2027-01-12

Chapter 1: Open the Doors
Lessons: 3 of 3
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

There is no name in it. Scholars paste it from their own school account, which tells you whose it is.

## 6. Design: screens and look

### 6.1 Screens

1. **Start screen.** A white panel with the DPA wordmark (once we have the file), "Current" in bold DPA Green, and one line about the game. First visit: Start and Use a save code. With saved progress: "This Chromebook has saved progress: Chapter 1, 2 of 3 checkpoints, 17 Pioneer Points. Is this yours?" with Keep going, Start fresh, and Use a save code.
2. **Chapter screen**, in lesson view or checkpoint view (layout below).
3. **Crew journal.** Two prompts with text boxes, then Finish chapter.
4. **Chapter complete.** Points earned, the outro text, and a large Copy my progress button.
5. **In-page dialogs,** built with `<dialog>`: Start fresh, Use a save code, Copy my progress (when the clipboard is blocked), How points work, and Open the worked solution. Never `alert`, `confirm`, or `prompt`.

Chapter screen at 1366 by 768, checkpoint view:

```
+------------------------------------------------------------------------------------+
| Current  /Chapter 1: Open the Doors/      [Pioneer Points 17] [Copy my progress] [More] |
+------------------------------------------------------------------------------------+
| Lesson 1 Done - Lesson 2 Done - Lesson 3 Done - Checkpoint 1 Open - 2 Locked - 3 Locked - Journal Locked |
+-----------------------------------+------------------------------------------------+
| Checkpoint 1: Sign the crew in    | main.py                                        |
|                                   | +--+-----------------------------------------+ |
| Ask for a crew member's name.     | | 1| name = input("Name: ")                  | |
| Print two lines, like the         | | 2|                                         | |
| example run.                      | +--+-----------------------------------------+ |
|                                   | To leave the editor, press Esc, then Tab.      |
| Example run                       | Answers, one per line                          |
| +-------------------------------+ | +--------------------------------------------+ |
| | Name: Jordan                  | | | Jordan                                     | |
| | Crew member: Jordan           | | +--------------------------------------------+ |
| | Status: ready                 | | [ Try ]  [ Check ]                             |
| +-------------------------------+ | Output                                         |
|                                   | +--------------------------------------------+ |
| [Show a hint (1 of 3)]            | | Name: Jordan                               | |
| [See the worked solution]         | | Crew member: Jordan                        | |
|                                   | +--------------------------------------------+ |
|                                   | [Keeper] Your code asked for more answers ...  |
+-----------------------------------+------------------------------------------------+
```

The lesson view uses the same frame. The left side holds the lesson text and "Try this," and the right side has Run, Reset example, and Next. More opens a panel with Use a save code, Start fresh, the theme toggle, and How points work. The step row names each state in words, never by color alone.

**Chosen look (settled with Jeff on 2026-12-21):** `docs/mockups/mockup-a-route.html`. The step row runs across the page, under the header, as seven stops: three lessons, three checkpoints, and the crew journal. A line joins the stops. It is solid up to the current step and dashed after it. Try and Check are both primary buttons. The mockup's labels and notes, such as "From Try. Try never counts as a Check." and "Hints show up here if a Check doesn't pass. They open one at a time, when you ask.", are approved drafts for `text/ui.json`. Mockups B (a step list in a sidebar) and C (steps inside the header) were set aside as too busy.

At 900 CSS pixels wide or less (a 1366 screen at 150% zoom or more), the page becomes one column: task, editor, Answers, buttons, output, Keeper, then hints. The header wraps to two rows, and the banner shortens to "Chapter 1."

### 6.2 Colors

Every pairing below was checked for contrast. Text needs 4.5:1 and control edges need 3:1.

| Token | Light | Dark | Use and contrast |
| --- | --- | --- | --- |
| page | `#F4F4F4` | `#243247` | Page background |
| panel | `#FFFFFF` | `#2E3E57` | Panels and cards |
| ink | `#243247` | `#FFFFFF` | Text: 13.0:1 on white, 11.8:1 on `#F4F4F4`; 10.8:1 on `#2E3E57` |
| panel edge | `#D9D9D9` | none | 1px on all four sides of light panels, for shape only |
| field edge | `#243247` | `#D9D9D9` | Editor, Answers box, secondary buttons: 13.0:1 on white; 7.7:1 on `#2E3E57` |
| primary | `#377421` fill, white text | same, plus a 1px `#D9D9D9` edge | Run, Try, Check, Next: white on green is 5.7:1. Green on dark navy is only 2.3:1, so dark mode adds the grey edge. |
| link | `#377421`, underlined | `#FFD966`, underlined | 5.7:1 on white; 7.9:1 on `#2E3E57`. Gold text appears only on navy. |
| accent | `#FFD966` fill, navy text | same | Points chip and the Keeper label: 9.5:1 |
| focus | `#243247` | `#FFD966` | 3px outline, 2px offset: 13.0:1 on white; 7.9:1 on `#2E3E57` |
| editor | `#FFFFFF` with ink | `#243247` with white | 13.0:1 |
| output | `#243247`, white text, answers in bold gold | same | Reads like a terminal in both modes: 13.0:1 and 9.5:1 |
| Keeper box | `#D9D9D9`, navy text | `#2E3E57`, white text | 9.2:1 and 10.8:1 |
| Earned badge | `#377421`, white text | same | 5.7:1 |
| Reviewed badge | `#D9D9D9`, navy text | same | 9.2:1 |

There is no red anywhere. Errors and checks that don't pass use the same navy and grey as everything else, and a heading in words ("Not yet") says what happened. Dark mode never sets green text.

### 6.3 Type

| Role | Font | Size |
| --- | --- | --- |
| Product name "Current" | Arial bold. White in the navy header; DPA Green on the start screen. | 1.5rem in the header, 2.5rem on the start screen |
| Headings | Arial bold | 1.75, 1.375, and 1.125rem |
| Body and labels | Arial | 1rem, line height 1.5 |
| Chapter tagline | Arial italic | 1rem |
| Code, output, numbers | JetBrains Mono, self-hosted | 0.9375rem, line height 1.5 |

Font stacks: `Arial, Arimo, "Liberation Sans", Helvetica, sans-serif` (ChromeOS shows Arimo, which has the same letter widths as Arial), and `"JetBrains Mono", Cousine, monospace`. Sizes use rem so zoom scales everything.

### 6.4 Shapes and components

- The header is the main banner. It's a navy bar with "Current" in white, the chapter title in a DPA Green block with an angled right edge, and the points in a gold chip. That angled edge is the page's one angled element.
- Panels are rectangles with a 6px corner radius, with no shadows, gradients, or borders on just one edge.
- Buttons are at least 44px tall with a 4px radius. A disabled button stays readable (grey fill, navy text) and says why in its label, such as "Python is loading."
- The editor is a `<textarea>` with a line number column beside it, since Debug First sends scholars to a line number. Spellcheck, autocorrect, and autocapitalize are off. Lines don't wrap, and the editor scrolls sideways inside itself. There's no syntax coloring in version 1, so no editor library is needed.
- Inline `style` attributes aren't used, because the CSP blocks them. Styling goes through classes.

### 6.5 Keyboard

- Tab order: header, step row, the left column, editor, Answers, Try, Check, output, Keeper, then hints.
- In the editor, Tab inserts four spaces and Shift+Tab removes up to four at the start of the line. Esc releases the editor, so the next Tab moves on. Chapter 1 needs no indentation, but later chapters do, so the engine handles it now.
- Ctrl+Enter runs a lesson example or a Try. It never runs Check, so every Check is a deliberate choice.
- Dialogs use `<dialog>` with `showModal()`. Focus moves into the dialog, Esc closes it, and focus returns to the button that opened it.
- The output panel and Keeper box are `aria-live="polite"`. Screen reader support isn't tested in version 1, but semantic HTML costs nothing.

## 7. Chapter 1 content (draft)

This is a draft for you to rewrite or approve. The final text goes in `game/chapters/chapter-1.json` and must pass the text checks in R-38.

**Opening:** A storm knocked out the power on your block last night. The neighborhood tech center is dark, and people are waiting outside. The crew has a backup battery and one old laptop. Keeper, the voice of the crew, will help you. Your first job is to open the doors.

**Lessons:**

| Step | Title | The idea | Example | Try this |
| --- | --- | --- | --- | --- |
| L1 | Say it with print | `print()` shows a line of text. A variable is a name that holds a value. | `place = "the tech center"`<br>`print("The crew is at", place)` | Change `place` to your own words. Run it again. |
| L2 | Ask with input | `input()` asks a question and waits for an answer. The answer is always text. | `name = input("What is your name? ")`<br>`print("Welcome to the crew,", name)`<br>Answers: `Jordan` | Change the answer in the Answers box. Run it again. |
| L3 | Text and numbers | `int()` turns text into a number. `str()` turns a number into text. Math works on numbers. | `rooms = int(input("How many rooms? "))`<br>`lights = rooms * 4`<br>`print("Lights to check: " + str(lights))`<br>Answers: `3` | Take out `str(` and its `)`. Run it, and read what Keeper says. Then put it back. |

L3's "Try this" shows scholars a Keeper message on purpose, before any checkpoint counts.

**Checkpoints:**

| Step | Title | Task | Answer sets and expected lines |
| --- | --- | --- | --- |
| C1 | Sign the crew in | Ask for a crew member's name. Print `Crew member:` and the name. Then print `Status: ready`. | `Jordan` gives `Crew member: Jordan`, `Status: ready`<br>`Sam Lee` gives `Crew member: Sam Lee`, `Status: ready`<br>`Ana` gives `Crew member: Ana`, `Status: ready` |
| C2 | Post the jobs | Ask for a name, then a job. Print one line, like `Jordan is on wiring.` | `Jordan`, `wiring` gives `Jordan is on wiring.`<br>`Sam`, `the radio` gives `Sam is on the radio.`<br>`Ana`, `snacks` gives `Ana is on snacks.` |
| C3 | Count the power | Ask how many rooms, then how many lights are in each room. Print the lights to check. Each light needs 2 batteries, so print the batteries needed too. | `3`, `4` gives `Lights to check: 12`, `Batteries needed: 24`<br>`5`, `2` gives `Lights to check: 10`, `Batteries needed: 20`<br>`1`, `6` gives `Lights to check: 6`, `Batteries needed: 12` |

**Hints and worked solutions.** Each checkpoint has three hints, from a nudge to a near-answer, and a worked solution with two notes. C1 and C2 were drafted after the plan review on 2026-12-21, following C3's pattern.

**C1, Sign the crew in**

Hints:

1. Start by asking for the name with `input()`. Save the answer in a variable, like `name`.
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

C2 is where scholars meet the space a comma adds. A line like `Jordan is on wiring .` gets the near-match pointer from R-13, aimed at the space before the period.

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

`vercel.json` (Render gets the same headers in `render.yaml`):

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

- Pyodide sits under a versioned path, `/pyodide/0.26.4/`, so it can be cached for a year and an upgrade gets a new path.
- In the Vercel project settings, turn off the Toolbar, Analytics, and Speed Insights (concern 8).
- Check that `.wasm` files are served as `application/wasm` and compressed, on both hosts.
- Check that Vercel's Hobby terms cover a free classroom game (from the tech stack).

## 9. Tests by success criterion

Per `AGENTS.md`, the tests for each criterion are written before the code that meets it.

| Criterion | Automated | Manual |
| --- | --- | --- |
| INT-01 | Playwright: lesson 1 reaches "ready to run" with no sign-in. A size report for `dist/`. | Cold load timed on a school Chromebook over school wifi. The class-size load test (concern 7). |
| INT-02 | Playwright: `while True: pass` through Try and through Check. Keeper's timeout line appears within the limit, typing in the Answers box works during the run, and the next run works after the restart. | |
| INT-03 | pytest: the matching cases in 4.3, any prompt wording, hard-coded output, and chapter data (sets differ, reference solutions pass). | |
| INT-04 | pytest: one real program per Keeper rule, an unknown error giving Debug First, and the text checks. | You read every Keeper line. |
| INT-05 | Vitest: the points paths in 5.3, hint and solution unlocking, Try never counting, and unchanged code never counting. Playwright: no hint is visible before a Check. | |
| INT-06 | Vitest: save code round trip, checksum, a cut-off code, line breaks in a code, blocked storage, Start fresh. Playwright: refresh keeps code and points, and a restore works in a fresh browser profile. | Restore on a second Chromebook. |
| INT-07 | Playwright: during a full playthrough, every request goes to the game's site, and all are GET. | |
| INT-08 | Playwright fails on any console error during the full playthrough. | Playtest notes in `docs/playtests/`. A full run on a school Chromebook with the console open. |
| INT-09 | Playwright with axe: AA contrast in light and dark. A keyboard-only run of checkpoint 1. A 683 by 384 viewport (1366 by 768 at 200%) with no sideways page scroll. | A quick look at 200% on a Chromebook. |

**Playtest notes** go in `docs/playtests/YYYY-MM-DD-chapter-1.md`. Each lists the date, grade levels, number of scholars, minutes to finish (fastest and slowest), where scholars got stuck, quotes with no names, and the changes made.

## 10. Build order

1. Host test on the school network: a one-line page on Vercel and on Render, opened on a school Chromebook (decides the host for INT-01).
2. Python setup with uv and pytest. Checker tests, then `checker.py` (INT-03, INT-04).
3. Worker and runner tests, then the worker and the 5-second timer (INT-02).
4. Progress rule tests, then `progress.js` (INT-05).
5. Storage, save code, and summary tests, then the code (INT-06).
6. Chapter engine, `chapter-1.json`, and the content tests (INT-03, INT-04).
7. Screens, colors, keyboard, and zoom (INT-09).
8. Headers and CSP, deploy, and the network check (INT-07, INT-01).
9. A full run on a school Chromebook, the class-size load test, the playtest, and fixes (INT-01, INT-08).
