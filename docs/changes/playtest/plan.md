# Plan: playtest

This plan serves CP-1 to CP-7 in `intent.md`. `docs/spec.md` already describes Chapter 1 as it will stand after this change (R-41 to R-45, and sections 4.4, 5.1 to 5.3, 6.1, 7, and 9), so the build makes the game match it. Each step writes its tests first and sees them fail. The plan ends when the build is done and `npm run check` passes. ui-check, the review, and `docs/IMPROVE.md` come after it.

## Files that change

### The game

| File | What changes | Criteria |
| --- | --- | --- |
| `game/chapters/chapter-1.json` | The steps run `l1`, `l2`, `c1`, `l4`, `c2`, `l3`, `c3`. A new lesson `l4`, "Join text with +". Each checkpoint gets `story` and `story_passed`, and the starter code from spec 7. C1 gets its new first hint and the task line about `#` notes. All text comes word for word from spec 7. | CP-1, CP-2, CP-3 |
| `game/checker/checker.py` | A `curly` rule in `_syntax_rule`, checked before `quote`. A `capital` rule in a new `_name_rule`, checked before `name`, with `{fix}` set to the lowercase name. `check_student` sets `no_input` on each set (spec 4.2). `RULES` gains `curly`, `capital` (`name`, `line`, `fix`), and `no-input`. | CP-4, CP-5 |
| `game/text/keeper.json` | The `curly`, `capital`, and `no-input` lines from spec 4.4. | CP-4, CP-5 |
| `game/js/keeper.js` | A small pure function that picks what Keeper shows after a Check: the set's error, the `no-input` line, or nothing. | CP-4 |
| `game/js/progress.js` | `isFree(code, starter)` (spec 5.3). | CP-6 |
| `game/js/app.js` | The checkpoint view shows `story` above the task. Every passing Check shows `story_passed` before the points line. `doCheck` asks `isFree` before it runs anything. A free Check shows "Nothing to check yet" and its note, and leaves the record, the output, and Keeper as they were. After a Check, Keeper shows what `keeper.js` picks. | CP-1, CP-4, CP-6 |
| `game/text/ui.json` | The free Check heading and note (spec 6.1), and the How points work line about it (spec 5.3). | CP-6 |
| `game/css/current.css` | Only if needed: the story lines in the checkpoint view, reusing the lesson intro's `story` style, and the step row if eight stops crowd it at 1366 by 768. | CP-1, CP-2 |

`engine.js`, `storage.js`, `savecode.js`, and `summary.js` shouldn't need to change. The step order in the chapter file already decides what opens when, the step row and headings already number steps by their place, and the saved state keeps its shape (spec 5.2). The tests in step 4 confirm this. If one fails, the fix goes in the module it points to.

### Tests

| File | What changes | Criteria |
| --- | --- | --- |
| `tests/fixtures/error-programs.json` | Programs for `curly` and `capital`, at least two each | CP-5 |
| `tests/checker/test_errors.py` | Rule order for the new rules, `fix` among the allowed placeholders, and `no-input` left out of "every rule has an error program", like `timeout`, since it isn't an error | CP-5 |
| `tests/checker/test_match.py` | `no_input` cases | CP-4 |
| `tests/content/test_chapter_data.py` | Story lines, the step order, and starters | CP-1, CP-2, CP-3 |
| `tests/content/test_unit3_only.py` | What each checkpoint may use | CP-2 |
| `tests/content/test_text_rules.py` | Story lines and starter notes join the checked text | CP-1, CP-3 |
| `tests/js/fixtures.js` | Chapter 1 in the new order, a finished state with four lessons, and the frozen old state and save code | CP-2, CP-7 |
| `tests/js/progress.test.js` | `isFree` and the new points paths | CP-6 |
| `tests/js/keeper.test.js` | The new lines and the Check-result picker | CP-4, CP-5 |
| `tests/js/engine.test.js` | The new order and unlocking | CP-2 |
| `tests/js/storage.test.js`, `savecode.test.js`, `summary.test.js` | Old progress loads, and the summary counts four lessons | CP-2, CP-7 |
| `e2e/helpers.js` | Seeded progress has all four lessons done | CP-2 |
| `e2e/checkpoint.spec.js`, `lessons.spec.js`, `access.spec.js`, `running.spec.js`, `saving.spec.js` | New tests, and updates where the new order or the starters change what a test sees (Proof) | CP-1 to CP-7 |

### Docs

- `docs/spec.md`: already updated. At the end, fix anything the build did differently, and the axe screen count in section 9 (15 to 17).
- `docs/STATUS.md`: an entry for the build.

## Order of work

1. **Freeze the old progress (CP-7).** Before anything else changes, make a saved state and a save code with today's three-lesson Chapter 1, and commit them as literal fixtures in `tests/js/fixtures.js`. One is in progress: `l1` to `l3` done, C1 Earned, C2 with one Check that didn't pass and code in its editor, and a journal entry. The other is finished. They have to come from this version, so this step goes first.
2. **Checker and Keeper lines (CP-4, CP-5).** Tests: the new error programs and rule order, the `no_input` cases, the new Keeper lines, and the Check-result picker. Then `checker.py`, `keeper.json`, and `keeper.js`. The Pyodide parity test runs the new programs in Pyodide 0.26.4.
3. **The free Check (CP-6).** Tests: the `isFree` cases and the three new points paths in spec 5.3. Then `isFree` in `progress.js`.
4. **Chapter 1 content, and old progress against it (CP-1, CP-2, CP-3, CP-7).** Tests: the chapter shape with story lines and starters, the step order, starters that fade and don't pass, what each checkpoint may use, the text rules on the new text, the engine and summary with the new order, and the frozen old progress against the real `chapter-1.json`. Then `chapter-1.json`.
5. **Screens (CP-1 to CP-7).** First `e2e/helpers.js`, then the new Playwright tests and the updates to the old ones. Then `app.js`, `ui.json`, and any CSS.
6. **Finish the build.** `npm run check` passes, Playwright included. Compare `docs/spec.md` with what was built and fix any drift. Add the `docs/STATUS.md` entry. The plan stops here.

## Risks

1. **Old finished progress locks the journal. Jeff decided on 2026-12-22 to keep it as the spec says.** The spec opens the journal only when every step is done or passed (spec 5.1). A scholar who finished the three-lesson chapter hasn't done the new Lesson 3, so their journal shows Locked, and Keep going lands on Lesson 3 until they do it. Their points, passed checkpoints, and journal text stay, and the summary still shows the journal text. The game went live on 2026-12-21, so only testers have progress from that version. A test pins this, so it doesn't change by accident.
2. **`capital` and a scholar's own names.** It uses the public names in `builtins` (no leading underscore). A scholar's own variable whose lowercase form is a built-in, such as `Sum` or `Max`, gets the capital line, not the `name` line. That's rare in Chapter 1, and the advice to use lowercase still fits.
3. **`curly` on a line with an apostrophe.** Per spec 4.4, `print("It’s fine)` gets the curly line, though the real slip is the missing closing quote. Retyping the quotes on that line, as the line says, still fixes it.
4. **Pyodide's messages.** `curly` reads Python 3.12's "invalid character" message, and `capital` reads NameError's name. The parity test runs every new program in Pyodide 0.26.4, so a difference shows up in step 2, not in class.
5. **Tests that assumed the old order or an empty editor.** These change because the spec changed, not to make code pass: the keyboard-only test (Tab in an empty editor, then typing the whole solution), the Locked checks in `lessons.spec.js`, "Go to the next step" after C1 (which now leads to Lesson 3), "Lesson 3 Done" in `saving.spec.js`, the step ids in `engine.test.js`, "Lessons: 3 of 3" in `summary.test.js`, and the seeded lessons in `e2e/helpers.js`. Each update says which CP it follows.
6. **Eight stops at 1366 by 768.** Each stop gets about 140 pixels, so "Earned, 10 points" may wrap and the row may get taller. The access tests check that nothing scrolls sideways, and ui-check compares the screen with mockup A after the build.
7. **The map of what each lesson teaches.** `test_unit3_only.py` needs a small map from each lesson to the ideas it adds, taken from spec 7. If the map is wrong, the test is too loose or blocks good content. It lives in the test, with a pointer to spec 7.
8. **The complexity limit of 15.** The new checks go in small helpers (`_syntax_rule`, `_name_rule`, and the Keeper picker), so `classify_error` and `doCheck` stay under it.
9. **The new text isn't signed off.** The build uses the spec 7 text word for word. Changes from Jeff's read go into `chapter-1.json` and spec 7 together, and the text tests run again. This doesn't block the build, but it does block the playtest.

## Proof

### Unit tests: pytest

- `tests/checker/test_errors.py`, with `tests/fixtures/error-programs.json` (CP-5, R-16):
  - `curly`: `print(“Hi”)`, `print("Hi”)` (one curly quote, which gets `curly`, not `quote`), and `print(‘Hi’)`, each with its line number.
  - `capital`: `Print("hi")` gives `{name: "Print", fix: "print"}`, and `name = Input("Name: ")` gives `fix: "input"`.
  - Still `name`: `Name` used for a variable made as `name`, and the existing `nme` typo.
  - Every rule except `timeout` and `no-input` has an error program, and `fix` is an allowed placeholder.
- `tests/checker/test_match.py` (CP-4, R-44):
  - `name = "Jordan"`, then the two C1 prints: set 1 passes, set 2 doesn't, and set 2 has `no_input: true`.
  - Code that calls `input()` but prints `Jordan` anyway has `no_input: false`.
  - A correct program passes, and no set has `no_input: true`.
  - Code with no `input()` that stops with an error has `no_input: false` and keeps its error.
  - A set with no answers has `no_input: false`.
- `tests/content/test_chapter_data.py` (CP-1, CP-2, CP-3, R-42, R-43):
  - Every checkpoint has `story` and `story_passed` as non-empty lists of text.
  - Chapter 1's steps run `l1`, `l2`, `c1`, `l4`, `c2`, `l3`, `c3`.
  - Each starter's answers are the first set's answers.
  - Each starter runs with its answers and no error, and none passes a Check as it is.
  - Starters fade: each has no more lines of code than the one before, and the last is empty. In Chapter 1, C1's starter has a line of code, and C2's has notes only.
- `tests/content/test_unit3_only.py` (CP-2, R-39): each checkpoint's starter and solution use only what the lessons before it teach. C1 gets `print`, `input`, and variables. C2 adds `+` on text. C3 adds `int`, `str`, and math. A C1 solution with `+` in it is caught.
- `tests/content/test_text_rules.py` (CP-1, CP-3, R-38): `story`, `story_passed`, and the `#` notes in starters join the checked text, so they pass the word, sentence-length, reading-level, and blocklist checks. The new Keeper and `ui.json` lines are already checked, and `keeper.json` has a line for every rule in `RULES`.

### Unit tests: Vitest

- `tests/js/progress.test.js` (CP-6, R-41):
  - `isFree` is true for empty code, spaces and blank lines, comments only (indented too), the starter as is, and the starter with spaces at line ends and extra blank lines.
  - It's false for one line of code, the starter with a line changed, and a comment with a line of code.
  - The three new paths in spec 5.3, run the way the page runs them (`isFree` first, then `afterCheck` only for a Check that isn't free): an empty editor checked twice, then a pass, gives 10. Comments only, then a pass, gives 10. The unchanged starter, then one Check that doesn't pass with no hints, then a pass, gives 7.
- `tests/js/keeper.test.js` (CP-4, CP-5): the `curly`, `capital`, and `no-input` lines with every placeholder filled, `{fix}` included. The picker gives the `no-input` line for a set with `no_input`, gives the error when there is one, and gives nothing for a passing Check.
- `tests/js/engine.test.js` (CP-2, R-09, R-15): the real chapter's step ids in the new order. C1 opens after two lessons. C2 stays Locked until Lesson 3 (`l4`) is done, even with C1 passed. Keep going after C1 lands on `l4`.
- `tests/js/storage.test.js` and `savecode.test.js` (CP-7, R-45): the frozen state loads from storage, and the frozen save code decodes, with code, Answers text, points, checkpoint records, finished lessons, and journal entries unchanged.
- `tests/js/summary.test.js` (CP-2, CP-7): a finished state says "Lessons: 4 of 4". The frozen state, against the real `chapter-1.json`, says "Lessons: 3 of 4" with its points and journal text. In it, `l4` is Open, C1 is still Earned, C2 is Locked, and Keep going lands on `l4`. The frozen finished state keeps all three checkpoints passed with their points and its journal text in the summary, and its journal is Locked until `l4` is done (Risk 1).
- `tests/js/pyodide-parity.test.js`: no change. It runs the new error programs in Pyodide 0.26.4.

### End-to-end tests: Playwright

- `e2e/checkpoint.spec.js`:
  - CP-1, R-42: each checkpoint shows its story line above the task. A passing Check shows its center line when Earned, when Reviewed, and on a Check after it already passed.
  - CP-3, R-43: C1 opens with its starter and `Jordan`, C2 with its notes and `Jordan` and `wiring`, and C3 empty with `3` and `4`.
  - CP-6, R-41: a Check on the unchanged C1 starter shows "Nothing to check yet" and its note. No hint button appears, the output, Keeper, points, and saved record stay as they were, and the starter with spaces at line ends and blank lines added is still free. An emptied editor and comments only are free too. The next Check that doesn't pass counts as the first, and "Show a hint (1 of 3)" appears.
  - CP-4, R-44: `name = "Jordan"` gets "Not yet" on answer set 2, with Keeper's `no-input` line. Code that calls `input()` but prints `Jordan` gets "Not yet" without it. A passing Check shows no Keeper line.
  - Updated for CP-2: after C1 passes, "Go to the next step" opens "Lesson 3: Join text with +".
- `e2e/lessons.spec.js` (CP-2, R-09): the step row shows eight stops in chapter order. C1 stays Locked until Lessons 1 and 2 are done with Next, and Next from Lesson 2 opens C1. Lesson 3 is "Join text with +", and its example prints `The computer lab is dark.` C2 stays Locked after C1 passes until Lesson 3 is done.
- `e2e/running.spec.js` (CP-5, R-16): a Try with `Print` shows the capital line with "main.py, line N", and a Try with curly quotes shows the curly line.
- `e2e/access.spec.js` (R-33 to R-35): the keyboard-only test runs from the start screen through two lessons to C1, fills in the starter's blank lines from the keyboard, and passes with 10 points and the center line. Axe checks two more screens in both modes: a passing Check with its center line, and a free Check. The eight-stop row doesn't scroll sideways at 1366 by 768, and it wraps into a grid at 683 by 384.
- `e2e/saving.spec.js` (CP-7): progress from the three-lesson chapter, seeded in storage, opens on Keep going at "Lesson 3: Join text with +", with C1's code and the points back. The existing tests pass with four lessons.

`npm run check` passes: formatting, lint, complexity, types, gitleaks, and every pytest, Vitest, and Playwright test, with unit coverage at 80% or more.
