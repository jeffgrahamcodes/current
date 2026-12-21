# Tech Stack: Current

Status: Draft v0.1. Companion docs: intents.md (what the product must do), brand.md (look and feel), Current_Design.md (story and chapter map).

Current is a browser-only game. There is no server, no database, and no accounts in version 1. The whole game runs in the scholar's browser, so it works on a school Chromebook with nothing to install.

## Stack

1. **Frontend:** plain HTML, CSS, and JavaScript (ES modules), in `game/`. No framework in version 1, since the page is one screen with a code editor, a few panels, and a results list. Plain JavaScript keeps the build simple and the file easy for a teacher to read.
2. **Python runtime:** Pyodide v0.26.4, loaded from `cdn.jsdelivr.net/pyodide/v0.26.4/full/`. It runs real CPython in the browser, so error messages match what scholars will see later in CodeHS.
3. **Student code sandbox:** a Web Worker that loads Pyodide and runs student code with a hard timeout of 5 seconds. The main page stays responsive while the worker runs. This is required by INT-02, and it replaces the current main-thread run.
4. **Checker:** a Python module, `game/checker/checker.py`, with one function, `run_student(code, answers_json)`. It runs the student's code with scripted `input()` answers, captures printed lines, and returns JSON. The page and the tests call the same function.
5. **Saved progress:** browser `localStorage`, with a try/catch around every read and write (INT-06). Nothing else is stored.
6. **Hosting:** static files only, on a school-approved site. Not chosen yet.

## Repo layout (proposed)

```
game/
  index.html          page shell, styles, and Keeper panel
  js/                 app logic, editor, points, journal, storage
  worker/             Pyodide worker and timeout handling
  checker/            checker.py and chapter test sets (JSON)
  chapters/           chapter content: lessons, hints, solutions, Keeper lines
tests/
  checker/            pytest tests for checker.py and error mapping
  js/                 Vitest tests for points, storage, and hint logic
e2e/                  Playwright end-to-end tests in Chrome
docs/                 intents.md, brand.md, this file, design doc
package.json          npm scripts and dev dependencies
```

Chapter content lives in data files, not in the page code, so Chapter 2 can be added without touching the game logic.

## Commands

Commands are npm scripts in `package.json` at the repo root. They work the same on Mac, Linux, and Windows.

- `npm run dev` serves `game/` on a local port with Vite (a dev server only; the built files are plain static files).
- `npm test` runs the pytest checker tests, the Vitest tests, and the Playwright tests, and fails if any test fails.
- `npm run build` copies the game to `dist/`, ready to upload to the approved host.

## Testing

- **Checker and error mapping (pytest):** correct and incorrect programs for each chapter, the error table rows, and the timeout behavior of the worker.
- **Game logic (Vitest):** points rules in INT-05, hint unlocking, and storage fallback when `localStorage` is blocked.
- **End to end (Playwright Test with the installed Google Chrome):** a full Chapter 1 run in a real browser, including an infinite loop that must stop within 5 seconds. Playwright starts the local server itself, so `npm test` needs nothing else running.
- **Device check (manual):** one full run on a school Chromebook before classroom use.

Tests use no real scholar data. Any test that writes to storage clears it at the start and end.

## Constraints

- No install, no plugins, no admin rights on the scholar's device.
- No network requests except the Pyodide runtime and the game's own files.
- The Content Security Policy allows scripts only from the game's own origin and the jsDelivr CDN.
- No `alert`, `confirm`, or `prompt` anywhere in the game.
- Clipboard access (for the journal copy button) is wrapped in try/catch, since some Chromebook settings block it.
- Pyodide's first load can take time on a school network, so the page shows a loading message and the target is under 20 seconds (INT-10).

## Known gaps in the prototype

- The student code runs on the main thread, so an infinite loop freezes the tab. The Web Worker in item 3 fixes this.
- Points and code are not saved between visits. `localStorage` fixes this.
- The repo does not exist yet. The current prototype is a single artifact page.

## Decisions to confirm

1. No build step for version 1, with Vite used only for the dev server.
2. Plain JavaScript, not TypeScript, to keep the code readable for a teacher.
3. Pytest for the checker, since the checker is Python, and Playwright for the browser tests.
4. Hosting on a school-approved site, which is still open.