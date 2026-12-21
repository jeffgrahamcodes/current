# Plan: Current, version 1

Status: Draft for approval, 2026-12-21. Built from `docs/intent.md` and `docs/spec.md` (Draft v0.3). Risks 6 to 9 were settled with Jeff on 2026-12-21, and the spec was updated to match. Serves INT-01 to INT-09. Requirement numbers (R-01 to R-41), concern numbers, and section numbers refer to the spec.

Per `AGENTS.md`, no code changes until Jeff approves this plan and the spec.

**Where this plan differs from the spec's build order (section 10):**

- **Pyodide under the CSP comes first.** Phase 1 loads Pyodide in a worker under the real CSP before anything is built on it (concern 9). If it needs `'unsafe-eval'`, work stops for a decision.
- **The host test moves to Jeff's track.** School is out until January, so the Vercel and Render test can't run first. No code depends on its answer until Phase 9.
- **`vercel.json` comes in Phase 1, not near the end.** The end-to-end tests serve the built game with its real headers from the first test on, so a CSP problem shows up as soon as it's made.

**Added beyond the spec (please approve):**

- `scripts/serve.mjs`, a small local server that sends the `vercel.json` headers. Vite's dev server doesn't send them, and its style injection breaks under `style-src 'self'`, so Playwright runs against `dist/` through this server. `npm run dev` stays on Vite.
- `game/js/hash.js`, the FNV-1a hash, shared by `progress.js` and `savecode.js`.
- A Pyodide parity test. The error programs from the pytest cases also run through `checker.py` inside Pyodide 0.26.4 (in Node), to catch any message differences between local Python 3.12 and Pyodide's.
- A test that `render.yaml` sends the same headers as `vercel.json`.
- `textstat` as a Python dev dependency, for the Flesch-Kincaid check in R-38.

## 1. Files that change

Nothing in `game/`, `tests/`, or `e2e/` exists yet, so almost every file is new.

### Project setup

| File | Change | What it holds | Phase |
| --- | --- | --- | --- |
| `package.json`, `package-lock.json` | New | Scripts `dev`, `build`, `test` (plus `test:py`, `test:js`, `test:e2e`). `pyodide` pinned to exactly 0.26.4. Dev: `vite`, `vitest`, `@playwright/test`, `@axe-core/playwright`. `npm test` runs `uv run pytest`, then Vitest, then Playwright. | 0 |
| `pyproject.toml`, `uv.lock` | New | `pytest` and `textstat` as dev dependencies, added with `uv add --dev`. No package code. | 0 |
| `.python-version` | New | `3.12`, to match Pyodide 0.26.4. | 0 |
| `vitest.config.js` | New | Runs `tests/js/` in Node. | 0 |
| `playwright.config.js` | New | Installed Google Chrome (`channel: "chrome"`). Builds `dist/` and starts `scripts/serve.mjs`. `BASE_URL` points the same tests at a deployed preview. | 0 |
| `scripts/copy-pyodide.mjs` | New | Copies the runtime from `node_modules/pyodide` into `game/pyodide/0.26.4/`. Runs after `npm install`. | 0 |
| `scripts/build.mjs` | New | Copies `game/` to `dist/` and prints a size report, raw and gzipped (INT-01). | 0 |
| `scripts/serve.mjs` | New | Serves `dist/` with the headers from `vercel.json`, and `.wasm` as `application/wasm`. | 0 |
| `.gitignore` | Changed | Add `game/pyodide/`. | 0 |
| `vercel.json` | New | Headers and caching from spec section 8. | 1 |
| `render.yaml` | New | The same headers for Render. | 9 |

### The game (`game/`)

| File | Change | What it holds | Requirements | Phase |
| --- | --- | --- | --- | --- |
| `index.html` | New | Page shell: start screen, chapter screen, journal, chapter complete, and the `<dialog>`s. No inline scripts or styles. | R-01, R-29 | 1, 3, 7 |
| `worker/python-worker.js` | New | Loads Pyodide and `checker.py`. Answers `run` and `check` messages (spec 4.1). | R-04 | 1, 3 |
| `checker/checker.py` | New | `run_student`, `check_student`, `classify_error` (spec 4.2 to 4.4). | R-06, R-07, R-11, R-13, R-14, R-16, R-17 | 2 |
| `js/runner.js` | New | Starts the worker at page open, the 4.5 s timer, ends and restarts the worker, one run at a time. | R-01, R-02, R-05 | 1, 3 |
| `js/keeper.js` | New | Turns an error result into Keeper text from `keeper.json`. | R-16, R-17 | 3 |
| `js/hash.js` | New | FNV-1a, shared by progress and save code. | R-41, R-26 | 4 |
| `js/progress.js` | New | Points, hints, solution, and Check counting (spec 5.3). Pure functions. | R-10, R-19 to R-21, R-41 | 4 |
| `js/engine.js` | New | Loads chapters from `chapters/index.json`. Step states and unlocking. | R-09, R-15 | 4, 6 |
| `js/storage.js` | New | `localStorage` or memory, the half-second write delay, Start fresh. | R-24, R-27, R-28 | 5 |
| `js/savecode.js` | New | Encode and decode `CUR1.` codes (spec 5.5). Pure functions. | R-26 | 5 |
| `js/summary.js` | New | The progress summary text (spec 5.6). Pure function. | R-23, R-25 | 5 |
| `js/editor.js` | New | Textarea with line numbers, Tab and Shift+Tab, Esc to leave, Ctrl+Enter. | R-33 | 7 |
| `js/app.js` | New | Screens, events, dialogs, clipboard fallback, theme toggle. | R-08, R-22, R-25 to R-29, R-36 | 3, 7, 8 |
| `css/current.css` | New | Brand tokens and mockup A's layout, light and dark, one column at 900px. | R-34, R-35 | 8 |
| `favicon.svg` | New | White "C" on DPA Green. | R-30 | 8 |
| `fonts/` | New | JetBrains Mono woff2 files and the OFL license, copied from `docs/mockups/fonts/`. | R-30 | 0 |
| `chapters/index.json` | New | The list of chapter files, in order. | Intent | 6 |
| `chapters/chapter-1.json` | New | Chapter 1 lessons, checkpoints, sets, hints, solutions, journal, intro, outro. | R-12, R-39 | 6 |
| `text/keeper.json` | New | Keeper lines by rule. Draft in Phase 3, final in Phase 6. | R-16 to R-18 | 3, 6 |
| `text/ui.json` | New | Labels, notes, start screen text, dialog text. Mockup A's approved labels go here. | R-37 | 6, 7 |
| `pyodide/0.26.4/` | Generated | Copied by the script. Not committed. | R-30 | 0 |

### Tests

| File | Change | Phase |
| --- | --- | --- |
| `tests/checker/conftest.py` | New: imports `game/checker/checker.py` | 2 |
| `tests/checker/test_run.py`, `test_match.py`, `test_errors.py` | New | 2 |
| `tests/fixtures/error-programs.json` | New: one real program per Keeper rule, shared by pytest and the parity test | 2 |
| `tests/content/test_chapter_data.py`, `test_unit3_only.py`, `test_text_rules.py`, `blocklist.txt` | New | 6 |
| `tests/js/keeper.test.js`, `pyodide-parity.test.js` | New | 3 |
| `tests/js/progress.test.js`, `engine.test.js` | New | 4 |
| `tests/js/storage.test.js`, `savecode.test.js`, `summary.test.js` | New | 5 |
| `tests/js/hosting.test.js` | New | 9 |
| `e2e/fixtures.js` | New: shared guards for console errors, requests, and storage | 1 |
| `e2e/load.spec.js`, `network.spec.js` | New | 1 |
| `e2e/running.spec.js`, `timeout.spec.js` | New | 3 |
| `e2e/lessons.spec.js`, `checkpoint.spec.js`, `saving.spec.js` | New | 7 |
| `e2e/access.spec.js` | New | 8 |
| `e2e/playthrough.spec.js` | New | 9 |

### Docs

| File | Change | Phase |
| --- | --- | --- |
| `docs/plan.md` | New: this plan | Now |
| `docs/TECH_STACK.md` | Changed: the concern 16 changes, plus `scripts/serve.mjs` and `textstat` | 0 |
| `docs/STATUS.md` | Changed: one line at the end of each phase | Every phase |
| `docs/playtests/` | New: notes for the timed loads, the Chromebook run, and the playtest | 10 |
| `docs/spec.md` | Changed only if a phase turns up a design change, after approval | As needed |

Not changed: `docs/intent.md`, the mockups, and the `brand` skill (unless the check against the DPA brand file changes a color).

## 2. Order of work

Every phase follows the same loop: write the tests, see them fail, write the code, run `npm test` until it passes, then add a line to `docs/STATUS.md`.

| Phase | Work | Serves | Needs school days |
| --- | --- | --- | --- |
| 0 | Groundwork | All, indirectly | No |
| 1 | Pyodide in a worker, under the real CSP | INT-01, INT-07 | No |
| 2 | The checker | INT-03, INT-04 | No |
| 3 | Running code from the page | INT-02, INT-04 | No |
| 4 | Progress rules | INT-05 | No |
| 5 | Saving logic | INT-06 | No |
| 6 | Chapter 1 content | INT-03, INT-04 | No |
| 7 | Screens and flows | INT-05, INT-06 | No |
| 8 | Look, keyboard, and zoom | INT-09 | No |
| 9 | Deploy | INT-07, INT-01 | Host test result only |
| 10 | School Chromebooks and playtest | INT-01, INT-06, INT-08, INT-09 | Yes |

Phase 2 can run alongside Phases 4 and 5, since the Python checker and the pure JavaScript modules don't touch each other.

### Phase 0: Groundwork

- **Before starting:** Jeff approves the spec and this plan.
- **Work:** apply the concern 16 changes and the additions above to `docs/TECH_STACK.md`. Set up uv (`.python-version`, `pyproject.toml`, `uv add --dev pytest textstat`) and npm (`package.json`, Pyodide pinned at 0.26.4, Vite, Vitest, Playwright, axe). Write the three scripts. Add `game/pyodide/` to `.gitignore`. Copy the fonts into `game/fonts/`. Add one placeholder test per runner.
- **Done when:** `npm test` runs pytest, Vitest, and Playwright and passes, and `npm run build` makes `dist/` with Pyodide in it.

### Phase 1: Pyodide in a worker, under the real CSP

- **Serves:** INT-01, INT-07 (concern 9).
- **Tests first:** `e2e/fixtures.js`, `e2e/load.spec.js` (the worker reports ready, no console errors, every request same-site, and the guard catches a request made from inside the worker), and `e2e/network.spec.js` (headers).
- **Then:** `vercel.json`, the `index.html` shell, `python-worker.js` loading Pyodide from `/pyodide/0.26.4/`, and the start-up part of `runner.js`.
- **Stop and ask if:** Pyodide needs `'unsafe-eval'` or makes any request off the site. Either one changes a tech-stack constraint.
- **Done when:** both specs pass in the installed Chrome.

### Phase 2: The checker

- **Serves:** INT-03, INT-04.
- **Tests first:** `tests/fixtures/error-programs.json` and the three files in `tests/checker/`.
- **Then:** `checker.py`, with `run_student`, `check_student`, and `classify_error`.
- **Done when:** `uv run pytest` passes.

### Phase 3: Running code from the page

- **Serves:** INT-02, INT-04.
- **Tests first:** `keeper.test.js`, `pyodide-parity.test.js`, `running.spec.js`, and `timeout.spec.js`.
- **Then:** the `run` and `check` messages in the worker. In `runner.js`: the timer, ending the worker, the restart, and "Python is restarting." Then `keeper.js`, `keeper.json` with the draft lines from spec 4.4, and a bare checkpoint panel (editor, Answers, Try, Check, output, Keeper box) with no styling. Tests find controls by role and label, the way a scholar does, so they keep working after Phase 8 restyles the page.
- **Done when:** an endless loop stops within 5 seconds through Try and through Check, and the next run works.

### Phase 4: Progress rules

- **Serves:** INT-05.
- **Tests first:** `progress.test.js` and the unlocking part of `engine.test.js`.
- **Then:** `hash.js`, `progress.js`, and the step states in `engine.js`.
- **Done when:** every points path in spec 5.3 passes.

### Phase 5: Saving logic

- **Serves:** INT-06.
- **Tests first:** `storage.test.js`, `savecode.test.js`, and `summary.test.js`.
- **Then:** `storage.js`, `savecode.js`, and `summary.js`.
- **Done when:** the save code round trip and every bad-code case pass, and blocked storage falls back to memory.

### Phase 6: Chapter 1 content

- **Serves:** INT-03, INT-04, and the intent's content rules.
- **Before finishing:** Jeff approves or rewrites the Chapter 1 text in spec section 7, including the hints and worked solutions for all three checkpoints, and the Keeper lines in spec 4.4.
- **Tests first:** the three files in `tests/content/` and the chapter-loading part of `engine.test.js`.
- **Then:** `chapters/index.json`, `chapter-1.json`, the final `keeper.json`, `ui.json` with mockup A's labels, and chapter loading in `engine.js`.
- **Done when:** the content tests pass and Jeff has signed off on the text.

### Phase 7: Screens and flows

- **Serves:** INT-05, INT-06, and the intent's lessons and journal.
- **Tests first:** `lessons.spec.js`, `checkpoint.spec.js`, and `saving.spec.js`.
- **Then:** in `app.js`, the start screen, the chapter screen in lesson and checkpoint views, the journal, chapter complete, and the dialogs in spec 6.1. Then `editor.js`, and the wiring to progress, storage, save code, and summary.
- **Done when:** the three specs pass.

### Phase 8: Look, keyboard, and zoom

- **Serves:** INT-09.
- **Tests first:** `access.spec.js`.
- **Then:** `current.css` from the brand tokens and mockup A (the header banner, the step route, panels, buttons, editor, output), the one-column layout at 900px, the theme toggle, `favicon.svg`, and a marked wordmark placeholder on the start screen. Walk the `brand` skill's checklist, and check any new color pairing with `contrast.mjs`.
- **Done when:** `access.spec.js` passes in light and dark mode.

### Phase 9: Deploy

- **Serves:** INT-07, INT-01.
- **Before starting:** the host test result from Jeff's track. The Vercel Toolbar, Analytics, and Speed Insights are off, and the Hobby terms are checked.
- **Tests first:** `playthrough.spec.js` and `hosting.test.js`.
- **Then:** `render.yaml`. Set the host's build command (`npm run build`) and output folder (`dist`), and deploy a preview. Run `network.spec.js` and `playthrough.spec.js` against the preview with `BASE_URL`. Check the `.wasm` type and compression on the host with `curl -I`. Record the size report from `dist/`.
- **Done when:** both specs pass against the preview link.

### Phase 10: School Chromebooks and playtest

- **Serves:** INT-01, INT-06, INT-08, INT-09.
- **Work:** the manual rows under Proof, in this order: the oldest Chrome in the fleet and a timed cold load, a full run with the console open, a restore on a second Chromebook, a look at 200% zoom, the class-size load test, then the playtest. Fixes from the playtest follow the same loop, tests first. Revisit lessons-first (decision 4) with the playtest notes.
- **Done when:** every manual row has its note in `docs/playtests/`, and the changes from the playtest are made. That is version 1 done.

### Jeff's track (runs alongside, no code)

| Task | Needed before |
| --- | --- |
| Approve the spec and this plan | Phase 0 |
| Approve or rewrite the Chapter 1 text, hints, solutions (spec section 7), and Keeper lines (spec 4.4). The drafts are ready to review now. | End of Phase 6 |
| Get the DPA wordmark file, and check the hex values against the DPA brand file | End of Phase 8 (a placeholder works until then) |
| Run the host test on Vercel and Render on the first school day back | Phase 9 |
| Turn off the Vercel Toolbar, Analytics, and Speed Insights, and check the Hobby terms | First preview deploy, Phase 9 |
| Ask IT: own sign-ins, data erased at sign-out, oldest Chrome version in the fleet | Phase 10 (the Chrome version answer is needed early) |
| Book class time for the 10-Chromebook load test and the playtest | Phase 10 |

## 3. Risks

| # | Risk | What the plan does | Phase |
| --- | --- | --- | --- |
| 1 | Pyodide 0.26.4 may not load under a CSP without `'unsafe-eval'` (concern 9). | Phase 1 tests it before anything else. If it fails, one option is a looser CSP on the worker script only, since a worker takes its CSP from its own script's response, which keeps the page strict. That changes a tech-stack constraint, so it waits for Jeff. | 1 |
| 2 | After a timeout, the new worker reloads Pyodide. On an older Chromebook that could take several seconds of "Python is restarting." | `timeout.spec.js` logs the restart time, and Phase 10 measures it on a Chromebook. If it's too slow, the options are a spare worker kept loaded (about twice the memory) or Pyodide's interrupt buffer (needs cross-origin isolation headers). Either is a design change for Jeff. | 3, 10 |
| 3 | Error messages can differ between local Python 3.12 and Pyodide's 3.12, so pytest could pass while the browser shows the Debug First prompt. | `.python-version` pins 3.12, and the parity test runs every error program inside Pyodide 0.26.4. | 2, 3 |
| 4 | Playwright might not see requests or console errors from inside the worker, which would leave a hole in the INT-07 and INT-08 tests. | Phase 1 checks that the guard catches a request made from the worker. If it doesn't, the worker passes CSP violations and errors to the page, which logs them where the guard sees them. | 1 |
| 5 | Vite's dev server doesn't send the CSP, so tests run on it would miss CSP problems. | Playwright runs against `dist/` through `scripts/serve.mjs`, with the headers read from `vercel.json`. | 0 |
| 6 | The text checks can misfire. Flesch-Kincaid gives odd scores on a two-word label, and code like `int()` skews it. | **Settled:** remove code spans and `{placeholders}` before scoring, apply the grade check to blocks of 10 words or more, and apply the word rules to every string. Jeff reads the shorter text. R-38 now says this. | 6 |
| 7 | Two draft Keeper lines had edge cases. `too-much` said "2,000 lines," but output also stops at 50,000 characters. `int-text` read oddly for a blank answer ("`int()` got ''"). | **Settled:** `too-much` now says "a lot of text," and a new `int-blank` rule handles an empty answer (spec 4.4). | 2, 6 |
| 8 | R-20 said viewing the solution "marks the checkpoint Reviewed," but the intent and spec 5.2 say Reviewed means passed after viewing. | **Settled, following the intent:** viewing is recorded, the checkpoint stays Open, and the passing Check makes it Reviewed with 0 points. R-20 now says this, and the tests pin it. | 4 |
| 9 | Chapter 1 text is still a draft (concern 13). C1 and C2 had no hints or worked solutions. | **Settled:** draft hints and solutions for C1 and C2 are in spec section 7 for Jeff's review over the break. The Phase 6 content tests check whatever text is in the file. | 6 |
| 10 | 25 to 30 Chromebooks loading Pyodide at once (concern 7), and older Chrome versions in the fleet (concern 10). | Phase 10 runs the class-size test and the oldest-Chrome test before the playtest. Ask IT for the Chrome version early, since a version too old for Pyodide changes the plan. | 10 |
| 11 | The Vercel Toolbar on preview links loads outside scripts (concern 8). | Turn it off before the first preview. Running `network.spec.js` and `playthrough.spec.js` against the preview would catch it. | 9 |
| 12 | A host might not compress `.wasm` files or might send the wrong type. | Check both with `curl -I` on the preview, and on Render if it becomes the host. | 9 |
| 13 | Some browsers throw when the page reads `window.localStorage` at all, not only on `setItem`. | `storage.js` wraps the property read too, and `storage.test.js` covers both. | 5 |
| 14 | Few school days before the January playtest (concern 11). | Phases 0 to 9 need no school network and can finish over the break. Book Phase 10's class time early. | 10 |
| 15 | The brand hex values are estimates, and the wordmark file is missing (concern 12). | Colors live only in the tokens at the top of `current.css`, so a fix is a one-place change. The start screen uses a marked placeholder. Neither blocks the build. | 8 |

## 4. Proof

Version 1 is done when `npm test` passes and every manual row below has its note. Tests use no real scholar data, and any test that writes to storage clears it at the start and end.

### Unit tests: pytest (`uv run pytest`)

**`tests/checker/test_run.py`** (Phase 2, INT-03, INT-04)

- Each `print()` becomes a line. Text left without a newline when `input()` is called or the run ends becomes a line. (R-06)
- Prompts go to the transcript, never to the printed lines. The transcript keeps prompts, answers, and printed lines in the order they happened. (R-06)
- Each run starts in a fresh namespace, so a variable from one run isn't there in the next. (spec 4.2)
- Line numbers match the editor's, from the last `main.py` frame. (R-16)
- Answers the program doesn't read are ignored. One `input()` too many raises EOFError. (R-14)
- Output stops at 2,000 lines, and separately at 50,000 characters, with rule `too-much`. (R-07)

**`tests/checker/test_match.py`** (Phase 2, INT-03)

- The nine cases in spec 4.3, one test each. (R-11)
- Three different prompt wordings all pass. (INT-03)
- Spaces at the start of a line, capitals, and punctuation still count. (R-11)
- A program that hard-codes set 1's lines without reading input doesn't pass, on set 2. (INT-03)
- Check stops at the first set that doesn't pass and returns its answers, expected lines, printed lines, `missing`, and `near` with the first character that differs. `near` is `null` when no line is close. (R-13)

**`tests/checker/test_errors.py`** (Phase 2, INT-04), using real programs from `tests/fixtures/error-programs.json`

- At least one program per rule in spec 4.4: `indent`; `quote` (one-line and triple-quoted); `paren` (never closed, and unmatched); `syntax`; `name` (a typo, and text missing its quotes), with `{name}`; `text-math` (`"3" * "4"` and `"3" - "1"`); `mix` (`"Age: " + 5` and `5 + "a"`); `int-blank` (`int("")` and `int(" ")`); `int-text` (`int("ten")`), with `{value}`; `zero`; `eof-try` and `eof-check`, with `{count}`; and `too-much`. (R-16, R-14)
- Rule order holds: an IndentationError gets `indent`, not `syntax`; `"3" - "1"` gets `text-math`, not `mix`; and `int("")` gets `int-blank`, not `int-text`. (R-16)
- An error not on the list, such as an AttributeError, gets `debug-first` with Python's raw last line. (R-17)
- `text` keeps Python's "Did you mean" suggestion. (spec 4.2)

**`tests/content/test_chapter_data.py`** (Phase 6, INT-03)

- Every file in `chapters/index.json` exists and has the shape in spec 5.1. Step ids are unique.
- Each checkpoint has at least 2 answer sets (Chapter 1 uses 3), and no two sets expect the same lines. (R-12)
- Each reference solution passes every set through `check_student`. (R-12)
- For each checkpoint, a program that prints set 1's expected lines doesn't pass. (INT-03)
- Each lesson example runs with no error using its sample answers, and each reference solution runs with its checkpoint's starter answers without an EOFError. (R-08, R-14)
- Each checkpoint has 3 hints and a worked solution. The chapter has 2 journal prompts. (R-19, R-20, R-23)

**`tests/content/test_unit3_only.py`** (Phase 6)

- Every example, starter, and solution in Chapter 1 parses with `ast` and uses only an allow list: variables, `input`, `print`, `str`, `int`, and arithmetic. (R-39)

**`tests/content/test_text_rules.py`** (Phase 6, INT-04), over every scholar-facing string in the chapter files, `keeper.json`, and `ui.json`

- No exclamation marks, no "wrong," and no form of "fail." (R-18, R-38)
- Sentences of 20 words or fewer. With code and `{placeholders}` removed, each block of 10 words or more scores Flesch-Kincaid grade 7 or below. (R-38)
- Story text has none of the words in `tests/content/blocklist.txt`. (R-38)
- `keeper.json` has a line for every rule `classify_error` can return, and each line uses only the placeholders its rule fills. (R-16)
- Every `ui.json` key the JavaScript asks for exists. (R-37)

### Unit tests: Vitest (`npx vitest run`)

**`tests/js/progress.test.js`** (Phase 4, INT-05)

- The nine paths in spec 5.3 give the points listed. (R-21)
- The hint button opens at 1 Check that didn't pass, and the solution at 3. (R-19, R-20)
- `afterTry` never changes the record. (R-10)
- Checking the same code again doesn't count, and neither does code that differs only by spaces at the end of a line or blank lines. A real change does count. (R-41)
- Viewing the solution leaves the checkpoint Open. The next passing Check makes it Reviewed with 0 points. (R-20)
- A passed checkpoint never changes again, including after a save code restore. (R-21)

**`tests/js/engine.test.js`** (Phases 4 and 6, intent)

- The first time through, a checkpoint stays Locked until every lesson before it is done. A lesson is done when the scholar moves past its end with Next. (R-09)
- Once every lesson is done, lessons can be skipped. (R-09)
- Checkpoints open in order, after the one before is Earned or Reviewed. (R-15)
- The journal opens after the last checkpoint. (R-23)
- A second, test-only chapter loads by adding one line to the index, with no code change. (intent: chapters are data)

**`tests/js/keeper.test.js`** (Phase 3, INT-04, INT-02)

- Each rule gives its line, with `{line}`, `{name}`, `{value}`, and `{count}` filled in. (R-16)
- `debug-first` shows the Debug First checklist and the raw error. (R-17)
- `timeout` gives the "about 5 seconds" line. (R-05)

**`tests/js/pyodide-parity.test.js`** (Phase 3, INT-04)

- Every program in `error-programs.json` gets the same rule inside Pyodide 0.26.4 as it does under pytest.

**`tests/js/storage.test.js`** (Phase 5, INT-06)

- State saves and loads back. Writes wait half a second after the last change. (R-24)
- When reading `localStorage` throws, or `setItem` throws, the game keeps going from memory and raises the note once. (R-28)
- Start fresh removes every key that starts with `current.` and nothing else. (R-27)

**`tests/js/savecode.test.js`** (Phase 5, INT-06)

- A round trip gives back the same state, without the theme. (R-26)
- Spaces and line breaks in a pasted code are ignored. (R-26)
- A cut-off code, one changed character, a wrong prefix, bad JSON, a wrong format number, or the wrong shape each change nothing and give the plain message. (R-26)
- Journal text with accented letters and symbols survives the round trip. (R-26)
- A finished Chapter 1 with typical code and journal entries makes a code of about 3 to 5 KB. The test fails above 6 KB. (spec 5.5)

**`tests/js/summary.test.js`** (Phase 5, INT-06)

- A fixed state and date give exactly the text in spec 5.6. (R-25)
- Earned and Reviewed lines, blank journal entries, and no name anywhere. (R-23, R-32)
- The save code inside the summary decodes back to the same state. (R-26)

**`tests/js/hosting.test.js`** (Phase 9, INT-07)

- `render.yaml` sends every header in `vercel.json`, with the same values. (R-31)

### End-to-end tests: Playwright (`npx playwright test`)

All tests run in the installed Google Chrome against `dist/`, served with the real headers. The shared fixture in `e2e/fixtures.js` makes every test:

- fail on any console error (INT-08, R-40),
- fail on any request that leaves the site or isn't a GET (INT-07, R-30),
- start and end with clean storage.

**`e2e/load.spec.js`** (Phases 1 and 3, INT-01)

- The worker loads Pyodide from `/pyodide/0.26.4/` under the CSP and reports ready. (R-01, concern 9)
- Before Python is ready, run buttons are disabled and read "Python is loading," and the lesson text is readable. (R-02)
- Lesson 1's example becomes ready to run with no sign-in. The time is logged as a local baseline. (R-01)
- The request guard catches a request made from inside the worker. Checked once in Phase 1 with a test-only page. (risk 4)

**`e2e/network.spec.js`** (Phase 1, INT-07)

- `/`, the worker script, and a Pyodide file carry the CSP, `Referrer-Policy`, `X-Content-Type-Options`, and `Permissions-Policy` headers. (R-31)
- Pyodide files have the one-year immutable cache header, and `/` has `no-cache`. (spec 8)
- `.wasm` files are served as `application/wasm`. (spec 8)

**`e2e/running.spec.js`** (Phase 3, INT-02, INT-04)

- Student code runs in the worker, and a running program doesn't block the page. (R-04)
- A run with answers shows each prompt with its answer, and the printed lines, in order. (R-06)
- `while True: print("x")` stops at the output limit with Keeper's line, and the page stays usable. (R-07)
- A NameError and an EOFError show their Keeper lines, with the line number and Python's own error line in small code text. (R-16, R-14)

**`e2e/timeout.spec.js`** (Phase 3, INT-02)

- `while True: pass` through Try: Keeper's timeout line appears within 5 seconds of the click. (R-05)
- The same code through Check, with three answer sets: still within 5 seconds. (R-05)
- During the run, typing in the Answers box works and Tab moves focus. (R-05)
- After the stop, buttons read "Python is restarting," and then a normal run works. The restart time is logged. (R-05, risk 2)

**`e2e/lessons.spec.js`** (Phase 7, intent)

- A lesson example runs, can be changed and run again, and Reset example restores it. Output appears right under it. (R-08)
- The first time through, the first checkpoint stays Locked until each lesson is passed with Next. After that, lessons can be skipped. (R-09)

**`e2e/checkpoint.spec.js`** (Phase 7, INT-03, INT-05)

- Twenty Trys show no hint button and change no points. (R-10, R-19)
- No hint is visible before a Check. After a Check that doesn't pass, each click shows one more hint. (R-19)
- A Check that doesn't pass shows the set's answers, the expected lines, the scholar's lines, the first line it couldn't find, and the near-match pointer. (R-13)
- Checking unchanged code shows the same result with a note, and the count doesn't change. (R-41)
- After three Checks that don't pass, the solution button appears. It shows the Reviewed warning with Open the solution and Keep working. The solution is read-only. The step row still says Open until a passing Check, which marks the checkpoint Reviewed and opens the next one. (R-20, R-15)
- The header total matches the points table, and How points work explains it. (R-22, R-21)

**`e2e/saving.spec.js`** (Phase 7, INT-06)

- After a refresh, the code, answers, lesson progress, checkpoint records, points, journal text, and theme are all back. (R-24)
- Journal answers save as the scholar types and can be left blank. (R-23)
- Copy my progress puts the summary on the clipboard. With the clipboard blocked, the summary shows selected with "Press Ctrl+C to copy." (R-25)
- A save code copied in one browser profile restores everything in a fresh one. On a device that has progress, the page asks first. A bad code changes nothing and shows the plain message. (R-26)
- Start fresh asks first, clears the device, and returns to the start screen. (R-27)
- With storage blocked, the game runs and shows the note. (R-28)
- Every visit opens on the start screen. With saved progress, it shows the chapter, checkpoints, and points, never journal text, and asks "Is this yours?" (R-29)

**`e2e/access.spec.js`** (Phase 8, INT-09)

- Checkpoint 1, from the start screen to a passing Check, with the keyboard alone. Tab indents in the editor, Esc then Tab leaves it, and every control shows a focus ring. (R-33)
- Ctrl+Enter runs Try and never Check. (spec 6.5)
- Dialogs take focus, close on Esc, and return focus to the button that opened them. (spec 6.5)
- axe finds no AA contrast issues, in light and in dark mode, on the start screen, a lesson, a checkpoint after a Check with a hint open, the journal, chapter complete, and each dialog. (R-34)
- At 683 by 384 (1366 by 768 at 200%), the page is one column with no sideways scrolling outside the editor and output. (R-35)
- The theme follows the system setting, and the toggle is saved. (R-36)

**`e2e/playthrough.spec.js`** (Phase 9, INT-07, INT-08)

- All of Chapter 1, from the start screen to chapter complete, using the reference solutions from the chapter file, ending with Copy my progress. With the shared guards, this proves no request leaves the site, every request is a GET, and the console stays clean. (R-30, R-40)
- This file and `network.spec.js` also run against the deployed preview with `BASE_URL`, which would catch the Vercel Toolbar. (concern 8)

### Manual proof (notes in `docs/playtests/`)

| Check | Criterion | Phase |
| --- | --- | --- |
| Cold load on a school Chromebook over school wifi, nothing cached, timed until the first lesson example can run: 20 seconds or less | INT-01 (R-03) | 10 |
| 10 or more Chromebooks open the game at once; time the slowest | INT-01 (concern 7) | 10 |
| The oldest Chrome version in the fleet runs Chapter 1 | INT-01 (concern 10) | 10 |
| A save code copied on one Chromebook restores on another | INT-06 | 10 |
| Full Chapter 1 on a school Chromebook with the console open, no errors | INT-08 (R-40) | 10 |
| A look at 200% zoom on a Chromebook | INT-09 | 10 |
| 3 to 5 scholars play Chapter 1 in class. Notes with the date and grade levels and no names. Changes made. | INT-08 (R-40) | 10 |
| Jeff reads every Keeper line and the Chapter 1 text for tone, real people and businesses, and any request for personal details, plus the text under 10 words that the grade check skips | INT-04 (R-18, R-32, R-38) | 6 |

### Coverage by criterion

| Criterion | pytest | Vitest | Playwright | Manual |
| --- | --- | --- | --- | --- |
| INT-01 | | | load | Cold load, class-size test, oldest Chrome |
| INT-02 | | keeper | timeout, running | |
| INT-03 | test_run, test_match, test_chapter_data | | checkpoint | |
| INT-04 | test_errors, test_text_rules | keeper, pyodide-parity | running | Jeff's read |
| INT-05 | | progress, engine | checkpoint | |
| INT-06 | | storage, savecode, summary | saving | Second Chromebook |
| INT-07 | | hosting | network, playthrough, the request guard in every test | |
| INT-08 | | | playthrough, the console guard in every test | Chromebook run, playtest |
| INT-09 | | | access | 200% on a Chromebook |
