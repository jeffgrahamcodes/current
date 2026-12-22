# Tech Stack: Current

Status: Draft v0.4. Updated 2026-12-21 with the changes from the version 1 spec review, the additions in `docs/changes/mvp/plan.md`, and the checks in `docs/changes/harness/plan.md`. Companion docs: spec.md (what the product is and does), the `brand` skill (look and tone; `docs/BRAND.md` points to it), Current_Design.md (story and chapter map, not in the repo yet).

Current is a browser-only game. There is no server, no database, and no accounts in version 1. The whole game runs in the scholar's browser, so it works on a school Chromebook with nothing to install.

## Stack

1. **Frontend:** plain HTML, CSS, and JavaScript (ES modules), in `game/`. No framework in version 1, since the page is one screen with a code editor, a few panels, and a results list. Plain JavaScript keeps the build simple and the file easy for a teacher to read.
2. **Python runtime:** Pyodide v0.26.4, served from the game's own site, not a CDN. It runs real CPython in the browser, so error messages match what scholars will see later in CodeHS. Serving it ourselves keeps every network request on the game's own site (INT-07), and a school filter can't block it by blocking a CDN.
3. **Student code sandbox:** a Web Worker that loads Pyodide and runs student code. `runner.js` stops a run at 4.5 seconds by ending the worker and starting a new one, so code always stops within 5 seconds. The main page stays responsive while the worker runs. This is required by INT-02.
4. **Checker:** a Python module, `game/checker/checker.py`, `run_student(code, answers_json)` runs the student's code with scripted `input()` answers, captures printed lines, and returns JSON, and `check_student(code, sets_json)` does that for each answer set of a Check. `classify_error` picks Keeper's rule for an error. The page and the tests call the same functions. It replaces `input()` so prompt text stays apart from printed lines, and returns both the `print()` lines and a transcript of prompts and answers for the output panel. Try runs the answers from the Answers box. Check runs at least two scripted sets and compares only the `print()` lines, in order, ignoring extra printed lines, trailing spaces, and blank lines (INT-03).
5. **Saved progress:** browser `localStorage`, with a try/catch around every read and write (INT-06). It holds the scholar's code, points, lesson progress, and journal entries. The save code encodes the same data as text, so a scholar can restore it on another Chromebook. Start fresh clears it. Nothing else is stored.
6. **Hosting:** static files only, on Vercel, with Render as the backup if the school filter blocks Vercel. The school has approved both. Vercel's preview link for each branch lets Jeff play a chapter before it reaches scholars.

## Repo layout

```
game/
  index.html          page shell
  css/                current.css, the look in light and dark mode
  fonts/              JetBrains Mono and its license, served from the game's own site
  img/                dpa-wordmark.png, the DPA wordmark on the start screen
  js/                 app logic, editor, points, journal, storage, save code
  worker/             Pyodide worker and timeout handling
  checker/            checker.py
  chapters/           one JSON file per chapter: lessons, checkpoints, answer sets, hints, solutions, journal
  text/               keeper.json (Keeper lines) and ui.json (labels and notes)
  pyodide/            Pyodide runtime files, copied in by a script, not committed (in .gitignore)
tests/
  checker/            pytest tests for checker.py and error mapping
  content/            pytest tests for chapter data and the text rules
  js/                 Vitest tests for points, storage, save code, and hint logic
  hooks/              Vitest tests for the Claude Code hooks and the subagent files
  fixtures/           error programs shared by pytest and the Pyodide parity test
e2e/                  Playwright end-to-end tests in Chrome
scripts/              copy-pyodide.mjs, build.mjs, serve.mjs, test.mjs, check.mjs, steps.mjs
  claude-hooks/       the Claude Code hooks: check-on-stop, protect-env, readonly-reviewer, browser-output, browser-tools
docs/                 spec.md, changes/, STANDARDS.md, REVIEW.md, IMPROVE.md, STATUS.md, BRAND.md, mockups/, this file
package.json          npm scripts and dev dependencies
pyproject.toml        uv dev dependencies (pytest, textstat, ruff, ty, pytest-cov) and the ruff and ty settings, no package code
.python-version       3.12, the Python that Pyodide 0.26.4 runs
eslint.config.js      ESLint rules
tsconfig.json         tsc settings for game/js (game/worker/ has its own)
.prettierrc.json      Prettier settings, with .prettierignore for what it skips
.gitleaks-worktree.toml  gitleaks rules for the working tree, with the git-ignored .env allowed
vitest.config.js      Vitest, with its coverage thresholds
lefthook.yml          the git pre-commit hook
.claude/settings.json the Claude Code hooks
.claude/agents/       the reviewer and ui-check subagents
.github/workflows/ci.yml  CI: gitleaks, then npm run check:quick, on every push
```

Chapter content lives in data files, not in the page code, so Chapter 2 can be added without touching the game logic. Each chapter is one JSON file that holds its lessons, checkpoints, answer sets, and hints.

## Commands

Commands are npm scripts in `package.json` at the repo root. They work the same on Mac, Linux, and Windows.

- `npm run dev` serves `game/` on a local port with Vite (a dev server only; the built files are plain static files).
- `npm test` runs the pytest tests through `uv run pytest`, then the Vitest tests, then the Playwright tests (`scripts/test.mjs`). It runs all three even if one fails, ends with a pass or FAIL line for each, and exits with an error if any test failed. A stray `.only` in Vitest or Playwright fails the run instead of skipping the other tests. `npm run test:py`, `npm run test:js`, and `npm run test:e2e` run one runner each.
- `npm test` also fails if unit test coverage is under 80%. `test:py` runs pytest with `--cov=game/checker --cov-branch --cov-fail-under=80`. `test:js` runs Vitest with v8 coverage and 80% thresholds for lines, statements, functions, and branches (`vitest.config.js`), over every module in `game/js` and `game/worker` except `app.js`, `dom.js`, `editor.js`, `runner.js`, and `python-worker.js`. Those run only in the page, so the Playwright tests cover them. A new module counts unless it's added to that list. Since the npm scripts check the coverage of the whole suite, run a subset with the runner itself: `npx vitest run tests/js/keeper.test.js` or `uv run pytest tests/checker`.
- `npm run check` (`scripts/check.mjs`) runs the checks below, then `npm test`. It runs every step even if one fails, ends with a pass or FAIL line for each, and exits with an error if any failed. `scripts/steps.mjs` runs the steps for both `npm run check` and `npm test`.
- `npm run check:quick` runs the same checks with `npm run test:py` and `npm run test:js` in place of `npm test`, so it leaves out the Playwright tests.
- `npm run format` fixes the formatting: `prettier --write .`, then `uv run ruff format`.
- `npm run build` copies the game, including the Pyodide files, to `dist/`, ready to deploy, and prints a size report, raw and gzipped.
- `npm run serve` serves `dist/` with the headers from `vercel.json` through `scripts/serve.mjs`. Vite's dev server doesn't send those headers, so Playwright tests the built game through this server.
- `npm install` copies the Pyodide runtime from `node_modules/pyodide` into `game/pyodide/0.26.4/` (`scripts/copy-pyodide.mjs`) and installs the git pre-commit hook (see Hooks).
- Python tools run through uv, pinned to Python 3.12 in `.python-version` so pytest sees the same error messages as Pyodide 0.26.4. Dev dependencies are added with `uv add --dev`.
- gitleaks comes from Homebrew (`brew install gitleaks`), not npm or uv. Only `npm run check` needs it. CI downloads the same version from gitleaks' GitHub release.

## Checks

`npm run check` runs these in order, then `npm test`. Prettier and ruff format use a width of 120, the width the code already used.

- **Prettier** checks the formatting of the JavaScript, CSS, HTML, and JSON. `.prettierignore` leaves out `docs/`, Markdown, and the lock files.
- **ESLint** (`eslint.config.js`) runs the recommended JavaScript and typescript-eslint rules, which work on plain JavaScript, and its `complexity` rule allows at most 15 per function. `eslint-config-prettier` comes last, so ESLint leaves formatting to Prettier. The React Hooks and jsx-a11y plugins are left out, with Jeff's approval: the game has no React and no JSX, and the axe tests in Playwright cover accessibility (INT-09).
- **tsc** type-checks the plain JavaScript as it is, through `checkJs` and `noEmit`, with no move to TypeScript (decision 2). `tsconfig.json` covers `game/js` with the DOM types. `strict` is off on purpose, with Jeff's approval: TypeScript 6 turns it on by default, and it would ask for a JSDoc type on nearly every parameter. `game/worker/tsconfig.json` uses the worker types and checks only the files that start with `// @ts-check`, because the worker imports Pyodide's own JavaScript.
- **ruff format** and **ruff check** cover the checker and the pytest tests (`pyproject.toml`): ruff's default rules plus C901, which allows a complexity of at most 15, with a line length of 120. Markdown is left out, since ruff 0.17 would also format the Python blocks in the docs. The `exec` that runs the scholar's code in `checker.py` has a `# noqa: S102`, with Jeff's approval: running that code is the checker's job, and it runs in the Pyodide worker in the browser, not on a server. The catch-all `except BaseException` after it keeps its older `# noqa: BLE001`, with Jeff's approval: every error the scholar's code raises has to reach Keeper (decision 5 in `docs/changes/harness/plan.md`).
- **ty** type-checks the Python, with `game/checker` on its search path, since the tests import `checker.py` from there, as the worker does.
- **gitleaks** looks for secrets with its default rules, first in the git history, where nothing is allowed, so a committed `.env` fails, then in the working tree with `.gitleaks-worktree.toml`, which allows the git-ignored `.env`. The working-tree scan reads git-ignored files too, so any other local secret file, such as a `.env.local`, fails the check.

The tools are npm dev dependencies (ESLint 10, `@eslint/js`, typescript-eslint, TypeScript 6, `globals`, Prettier, `eslint-config-prettier`, `@vitest/coverage-v8`) and uv dev dependencies (ruff, ty, pytest-cov), except gitleaks, which comes from Homebrew.

## Hooks

- **Git pre-commit** (`lefthook.yml`). The `lefthook` npm package installs the hook when `npm install` runs, unless `CI` is set. `package.json` allows that install script in `allowScripts`, pinned to the lefthook version, so a lefthook update needs `npm install-scripts approve lefthook` again. The hook runs Prettier and ruff format on the staged files and adds the fixes to the commit. Then it runs, in parallel, ESLint and ruff check on the staged files, tsc and ty on the whole project when a JavaScript or Python file is staged (types cross files), and gitleaks on the staged changes with its default rules. It leaves out the tests, so a commit takes about a second. lefthook keeps the unstaged part of a partly staged file out of the commit, but tsc and ty read the files on disk, so an unstaged change can still affect them. The tools run through `npx --no-install`, so a worktree without `node_modules` fails instead of downloading other tools. `git commit --no-verify` skips the hook.
- **Claude Code** (`.claude/settings.json`, with the scripts in `scripts/claude-hooks/` and their tests in `tests/hooks/`):
  - A Stop hook, `check-on-stop.mjs`, runs `npm run check:quick` (about 5 seconds) when Claude finishes a turn. If it fails, the hook blocks the stop and sends the output to Claude to fix. When Claude stops again, the hook lets it, so it can't loop.
  - A PreToolUse hook, `protect-env.mjs`, blocks Edit, Write, and NotebookEdit on `.env` or `.env.` followed by anything, in any folder, except `.env.example`. It also blocks any Bash command that names one, reads included, since a command can write a file in too many ways to tell. It guards against mistakes, not a sandbox: a command that builds the name as it runs gets past it.
  - A PreToolUse hook, `readonly-reviewer.mjs`, acts only on the reviewer subagent's Bash calls (the hook input names the subagent in `agent_type`). It reads the command the way the shell splits it and allows it only when each part is a git command that reads (`diff`, `log`, `show`, `status`, `blame`, and the like, and `branch` to list branches, with `--no-pager` or `-C <folder>` allowed before them) or one of `grep`, `rg`, `ls`, `cat`, `head`, `tail`, `wc`, `find`, `sort`, `diff`, `pwd`, `cd`, and `echo`. It blocks redirects into files, `$(...)`, backticks, quotes that never close, and the options that write a file or run a program, such as `git -c`, `--output`, `find -exec`, and `sort -o`. It guards against mistakes, not a sandbox.
  - A PreToolUse hook, `browser-output.mjs`, acts on the tools of ui-check's `browser` server. Seven of them take a file name, which Playwright resolves against the project folder, and the hook blocks any file name outside `.playwright-mcp/`.
  - A PreToolUse hook, `browser-tools.mjs`, also acts on the tools of ui-check's `browser` server. Claude Code gives ui-check every tool of that server, whatever the tools list in `ui-check.md` says, including `browser_run_code_unsafe`, which runs any JavaScript in the Playwright server process. The hook blocks any tool of the server that the list doesn't name, and blocks them all if it can't read the list, so the list is what ui-check gets.

## Subagents

Two Claude Code subagents in `.claude/agents/`, both on Sonnet, each with only the tools it needs. A new session has them, and a running session picks up a new agent file, though not right away. Their hooks are in `.claude/settings.json`, not the agent files, since Claude Code skips an agent file's own hooks in a folder that isn't trusted and in `claude -p` sessions. `tests/hooks/agents.test.js` checks their models and tools.

- **reviewer** reviews the changes on a branch against `docs/REVIEW.md`: the commits since `main`, the uncommitted changes, and new files. It reports the Important findings, then at most five Nits, each with its file and line, and makes no fixes. It has Read, Grep, Glob, and Bash, and no tool that edits a file, and `readonly-reviewer.mjs` keeps its Bash to commands that read.
- **ui-check** checks the running app in Chrome through a Playwright MCP server of its own, set in its agent file: `@playwright/mcp` 0.0.88, headless, at 1366 by 768, with an empty browser profile each run. It needs the app running (`npm run build`, then `npm run serve`, or another address in its prompt). It opens each screen in spec 6.1 in light and dark mode, saves a screenshot of each in `.playwright-mcp/`, which git ignores, checks them against the `brand` skill (loaded at the start) and `docs/spec.md`, and reports what's broken and what's off-brand. It has no shell and no tool that edits a file. `browser-tools.mjs` keeps it to the browser tools its list names, and `browser-output.mjs` keeps every file its browser writes in `.playwright-mcp/`.

## CI

`.github/workflows/ci.yml` runs one GitHub Actions job, `check`, on every push to any branch. It checks out the whole git history, downloads gitleaks 8.30.1 from its GitHub release, and runs `gitleaks git` with the default rules, so a leaked secret anywhere in the history fails the run before anything else is installed. Then it sets up Node 26 with npm's cache and uv (`astral-sh/setup-uv@v10.4.2`, pinned to a full version since the action has no major version tags, with no uv version set, so it installs the latest uv), runs `npm ci`, and runs `npm run check:quick`: every check, pytest, and Vitest. It leaves out the Playwright tests, so the runner needs no browser, and they run only in a local `npm run check` or `npm test`. The workflow uses no secrets, its token can only read the repo, the checkout doesn't keep the token, and a run stops after 30 minutes.

## Testing

- **Checker and error mapping (pytest):** correct and incorrect programs for each chapter, in-order matching, any `input()` prompt wording passing, hard-coded output that must fail, and the error table rows. The timeout lives in JavaScript, so its test is in Playwright.
- **Chapter content (pytest):** chapter file shape, answer sets, reference solutions, Unit 3 concepts only, and the text rules. The reading-level check uses `textstat` for Flesch-Kincaid.
- **Game logic (Vitest):** the points table in INT-05, hint and solution unlocking, Try never counting as an attempt, the save code round trip, Start fresh, and the storage fallback when `localStorage` is blocked (INT-06).
- **End to end (Playwright Test with the installed Google Chrome):** a full Chapter 1 run in a real browser against `dist/` served with the real headers, including an infinite loop that must stop within 5 seconds and the worker timeout. It also checks that every network request goes to the game's own origin (INT-07), and covers keyboard-only play, contrast, and 200% zoom (INT-09). Playwright starts the local server itself, so `npm test` needs nothing else running.
- **Device check (manual):** one full run on a school Chromebook on the school network, before classroom use. Start with nothing cached and time the load until the first lesson example can run (INT-01, INT-08).

Tests use no real scholar data. Any test that writes to storage clears it at the start and end.

## Constraints

- No install, no plugins, no admin rights on the scholar's device.
- Every network request goes to the game's own origin, including the Pyodide runtime (INT-07).
- The Content Security Policy allows scripts only from the game's own origin, plus `'wasm-unsafe-eval'` so Pyodide can run.
- No `alert`, `confirm`, or `prompt` anywhere in the game.
- Clipboard access (for the Copy my progress button) is wrapped in try/catch, since some Chromebook settings block it. If it's blocked, the summary is shown selected so the scholar can copy it by hand.
- Pyodide's first load can take time on a school network, so the page shows a loading message. The target is the first lesson example ready to run within 20 seconds on a cold load over school wifi (INT-01).

## Decisions to confirm

1. No build step for version 1, with Vite used only for the dev server.
2. Plain JavaScript, not TypeScript, to keep the code readable for a teacher. `tsc` still type-checks the JavaScript as it is (`checkJs`, no build output), with `strict` off so the code needs no JSDoc types.
3. Pytest for the checker, since the checker is Python, and Playwright for the browser tests.
4. Vercel for hosting, pending the school network test, with Render as the backup. Check that Vercel's Hobby plan terms (personal, non-commercial use) cover a free classroom game.
5. Get the Pyodide files from the `pyodide` npm package and copy them into `game/pyodide/` with a script, instead of committing about 10 to 20 MB of runtime files.
6. Save code format: the saved progress as JSON with a format version, encoded as base64 text.
