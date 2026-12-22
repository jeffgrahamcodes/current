# Plan: harness

Serves H-01 to H-11 in `intent.md`. Jeff approved it on 2026-12-21 with the proposals below.

## What the checks find today

Measured on a scratch copy of the repo, with the tools' recommended settings.

| Check | Finds |
| --- | --- |
| Prettier | 56 files to reformat. At Prettier's default width of 80, 539 JavaScript lines would wrap. |
| ESLint, recommended JS and typescript-eslint | 4 unused variables |
| ESLint `complexity` at 15 | none |
| `tsc` with `checkJs` | 4 errors with `strict` off, 325 with `strict` on |
| `ruff format` | 8 files to reformat |
| `ruff check` (ruff 0.17 defaults) and C901 at 15 | 8: `classify_error` at complexity 18, `exec` in the checker (S102), 2 unused `noqa`, 2 import orders, FLY002, SIM102. The review found a ninth that an older `noqa` hides (decision 5). |
| `ty` | 20. 16 are ty not finding `checker.py`, fixed by telling ty where it is. 4 are real: textstat's functions and the socket patch in `tests/content/conftest.py`. |
| gitleaks, history and working tree | none |
| pytest coverage of `checker.py` | 96% |
| Vitest coverage of `game/js` and `game/worker` | 23% of lines. The logic modules are at 93 to 100%. `app.js`, `editor.js`, `runner.js`, `dom.js`, and the worker are at 0%, since only Playwright runs them. |

## Decisions for Jeff

1. **React Hooks and accessibility lint rules.** The game has no React and no JSX (plain JavaScript, TECH_STACK decision 2), so `eslint-plugin-react-hooks` and `eslint-plugin-jsx-a11y` would check nothing. jsx-a11y also doesn't support ESLint 10, so it would hold ESLint at 9, which is past its support. Proposed: leave both out. Accessibility stays covered by the axe WCAG AA tests in Playwright (INT-09). typescript-eslint's recommended rules work on plain JavaScript, so they stay.
2. **How strict `tsc` is.** `tsc` checks the JavaScript as it is, through `checkJs`, with no move to TypeScript. With `strict` off it finds 4 errors. With `strict` on it finds 325, 204 of them in `app.js`, and 255 of the 325 ask for a JSDoc type on almost every function parameter. Proposed: `strict` off, so the code stays plain to read. TypeScript 6 turns `strict` on by default, so `tsconfig.json` sets it to `false` on purpose. (This plan first called that "the default settings"; the setting and its 4 errors are the same.)
3. **What the 80% unit coverage covers.** Spec section 3 gives the logic modules to Vitest and the page to Playwright.
   - A. All of `game/js` and the worker. Needs unit tests for the screen code, and `app.js` builds the page when it loads, so it has to be split first. The new tests would mostly repeat Playwright's and depend on page structure. The biggest change by far.
   - B. Every module in `game/js` except the five that only run in the page (`app.js`, `editor.js`, `runner.js`, `dom.js`, the worker), plus `checker.py`. A new module counts unless it's added to that list. Smallest change, but it's a narrower 80% than A.
   - C. Vitest and Playwright coverage together, 80% across all game code. Not unit coverage alone, and `check:quick` can't enforce it without the Playwright tests.
   - Proposed: B.
4. **`exec` in the checker.** ruff's S102 flags `exec` in `checker.py`. Running the scholar's code is the checker's job, and it runs inside the Pyodide worker in the browser, not on a server. Proposed: one `# noqa: S102` on that line with a comment saying why. The rule stays on everywhere else.
5. **`except BaseException` in the checker.** Found in review, after the plan was approved. Jeff approved keeping the `noqa` on 2026-12-21. ruff 0.17's defaults include BLE001, which flags a catch-all `except`. `_run` in `checker.py` catches `BaseException` on purpose: every error the scholar's code raises goes to Keeper, including `OutputLimit`, which is a `BaseException` so scholar code can't catch it. An older `# noqa: BLE001` on that line hides the finding, so the first count missed it. Proposed: keep that one `noqa`. Catching less would let some errors skip Keeper.

Settings that aren't rules: Prettier and ruff format at a width of 120, the width the code already uses (ruff's default of 88 would wrap 55 Python lines), and Prettier's other defaults.

## Tools

- npm dev dependencies: `eslint` 10, `@eslint/js`, `typescript-eslint`, `typescript`, `globals`, `prettier`, `eslint-config-prettier`, `@vitest/coverage-v8`.
- uv dev dependencies: `ruff`, `ty`, `pytest-cov`.
- gitleaks comes from Homebrew, not npm or uv, so the README setup lists it.

## Files

- `eslint.config.js`, `.prettierrc.json`, `.prettierignore`: Prettier and ESLint on all the JavaScript, CSS, HTML, and JSON outside `docs/`: `game/`, `tests/`, `e2e/`, `scripts/`, the config files.
- `tsconfig.json` for `game/js` with the DOM types, and `game/worker/tsconfig.json` with the worker types. The worker imports Pyodide's own JavaScript, which `tsc` would check too, so the worker config checks only files that start with `// @ts-check`.
- `pyproject.toml`: ruff (width, C901 at 15, Markdown left out, since ruff 0.17 would format the Python blocks in the docs) and ty (where `checker.py` lives).
- `.gitleaks-worktree.toml`: gitleaks' default rules with `.env` allowed, for the working-tree scan, which reads git-ignored files too. The git history is scanned with the defaults alone, so a committed `.env` fails. The tsc and gitleaks commands are separate steps, so one failing doesn't hide the other.
- `vitest.config.js`: coverage with 80% thresholds for lines, statements, functions, and branches. `test:py` gets `--cov-fail-under=80`, so `npm test` enforces coverage too.
- `scripts/check.mjs`: runs format check, lint, types, secrets, and tests the way `scripts/test.mjs` runs the test runners, with `--quick` leaving out Playwright.
- `package.json`: `check`, `check:quick`, `format`.

## Steps

1. Tools and configs. Before fixing any code, confirm each check fails on a deliberate probe: bad formatting, an unused variable, a type error, a function over 15, a fake secret, and a drop in coverage. (H-01 to H-09)
2. `npm run format` across the repo, on its own, so the formatting changes stay apart from the fixes. (H-02, H-03, H-09)
3. Fix the findings, split by files so the work can run in parallel: JavaScript lint and types, Python lint and types (`classify_error` split up to get under 15, its tests unchanged), and any tests that coverage needs. (H-02 to H-07, H-10)
4. Review against `docs/REVIEW.md` and fix the Important findings.
5. `AGENTS.md`, README, `docs/TECH_STACK.md`, `docs/spec.md` (repo layout and commands), and `docs/STATUS.md`. (H-11)
6. Run `npm run check`. It must pass.

## Hooks (H-12 to H-14)

Jeff approved it on 2026-12-21 with decisions 6 to 8 as proposed. Claude Code supports all three: H-13 is a Stop hook and H-14 a PreToolUse hook.

### What I found

- `npm run check:quick` takes about 5 seconds today, so the Stop hook can run it at the end of every turn, including turns that change nothing.
- The npm `lefthook` package (2.3.3) runs `lefthook install` when npm installs it, unless `CI` is set. So `npm install` sets up the git hook, and a CI build skips it.
- gitleaks 8.30 scans only the staged changes with `gitleaks git --pre-commit --staged`.
- Claude Code gives a Stop hook `stop_hook_active`, which is true when Claude is already going on because a Stop hook blocked. A Stop hook that exits 2 blocks the stop and sends its stderr to Claude. A PreToolUse hook that exits 2 blocks the tool call and sends its stderr to Claude. Edits to the hooks in `.claude/settings.json` apply without a restart, and `claude -p` runs them too.
- A PreToolUse hook on Edit and Write doesn't see a file written by a shell command (decision 7).

### Decisions for Jeff

6. **Which files count as `.env`.** Proposed: a file named `.env`, or `.env.` followed by anything, in any folder, except `.env.example`. That's what `.gitignore` treats as secrets. The other choice is `.env` alone.
7. **Shell commands.** Claude can write a file with a Bash command as well as with Edit and Write. Proposed: the hook also blocks any Bash command that names a protected env file, reads included, since a command can write a file in too many ways to tell reads from writes. It's a guard against mistakes, not a sandbox: a command that builds the name as it runs gets past it. The other choice is Edit and Write only.
8. **What the pre-commit hook runs.** Proposed: Prettier and ruff format on the staged files, then, in parallel, ESLint and ruff check on the staged files, tsc and ty on the whole project (types cross files) when a JavaScript or Python file is staged, and gitleaks on the staged changes with its default rules, so a secret in a staged `.env` stops the commit, as it would fail the history scan. tsc and ty read the files on disk, so an unstaged change can still affect them. `git commit --no-verify` skips the hook.

### Files

- `package.json`: `lefthook` as a dev dependency.
- `lefthook.yml`: the pre-commit hook. A format group first (Prettier and ruff format, with `stage_fixed`), then lint, types, and gitleaks.
- `scripts/claude-hooks/check-on-stop.mjs`: runs the command it's given, `npm run check:quick` in the settings. If the command fails, it exits 2 with the output. With `stop_hook_active` it exits 0 and runs nothing. Taking the command as an argument lets the tests give it one that passes or fails.
- `scripts/claude-hooks/protect-env.mjs`: reads the tool call and exits 2 with a reason when it would touch a protected env file.
- `.claude/settings.json`: the Stop hook, and the PreToolUse hook for Edit, Write, and NotebookEdit, plus Bash if decision 7 is approved.
- The scripts go in `scripts/`, not `.claude/hooks/`, so Prettier and ESLint check them. Both skip `.claude/`.
- `tests/hooks/`: Vitest tests that run each script with a hook's JSON on stdin and check its exit code and message. `vitest.config.js` takes them in. Coverage still counts only the game's modules.

### Steps

1. Tests for the two Claude Code hook scripts, run and seen failing. (H-13, H-14)
2. The scripts and `.claude/settings.json`. (H-13, H-14)
3. lefthook and `lefthook.yml`. (H-12)
4. Test each hook for real:
   - Pre-commit, in a scratch clone with the hook installed: commit badly formatted JavaScript and Python (the commit goes through, formatted), then an unused variable, a ruff finding, a tsc error, a ty error, and a fake secret (each stops the commit), a partly staged file (the unstaged part stays out of the commit), and a failing test (the commit goes through, since the hook skips the tests). Time a typical commit.
   - The `.env` hook, in this session: try to change `.env` with Edit, Write, and a shell command, and check that each is blocked and `.env` is unchanged.
   - The Stop hook, in a headless `claude -p` run in a scratch clone with a planted formatting error: check that it blocks once with the failure, then lets Claude stop, and that it doesn't block when the checks pass.
5. Review against `docs/REVIEW.md` and fix the Important findings.
6. `AGENTS.md`, README, `docs/TECH_STACK.md`, `docs/spec.md`, and `docs/STATUS.md`. (H-12 to H-14)
7. Run `npm run check`. It must pass.

## CI (H-15)

Jeff asked for it on 2026-12-21: one job, `check`, on every push to any branch. gitleaks first, then Node, uv, and `npm run check` with the runner's Google Chrome, the Playwright report uploaded if the run fails, and no secrets. `astral-sh/setup-uv` has no major version tags, so it's pinned to its latest release, v10.4.2, with no uv version set, so it installs the latest uv.

### What I found

- Playwright's reporter is `list`, which writes no report, so there was nothing to upload (decision 9).
- `actions/checkout` fetches one commit by default, and gitleaks scans every commit, so the job fetches the whole history.
- GitHub sets `CI`, so `npm ci` copies Pyodide but doesn't install the lefthook git hook.
- Playwright's `channel: "chrome"` finds the Google Chrome already on GitHub's Ubuntu runner, so no browser is downloaded.
- Prettier formats YAML, so `npm run check` checks the workflow file too.

### Decision for Jeff

9. **The Playwright report.** Made to meet the request, for Jeff to confirm. When `CI` is set, Playwright writes its HTML report to `playwright-report/` (already git-ignored) as well as the list, with the traces of failed tests. Local runs don't change.

### Files

- `.github/workflows/ci.yml`, on `ubuntu-latest`:
  1. Check out the whole history, without keeping the token in the checkout, since nothing in the job pushes.
  2. Download gitleaks 8.30.1, the version used locally, from its GitHub release, and run `gitleaks git` with its default rules, as `npm run check` does, so a secret anywhere in the history fails the run before anything else is installed.
  3. Node 26, the local version, with npm's cache, and uv.
  4. `npm ci`, then `npm run check`.
  5. If any step failed, upload `playwright-report/`. A run that fails before Playwright has no report, so the upload skips quietly.
  - Beyond the request: `branches: ["**"]`, so pushing a tag doesn't run it; a token that can only read the repo; and a 30-minute limit, so a stuck run doesn't take GitHub's default of 6 hours.
- `playwright.config.js`: the HTML reporter when `CI` is set.

### Steps

1. Check that Prettier checks YAML under `.github/`: a badly formatted probe workflow in a scratch folder fails `prettier --check`.
2. Check that Playwright with `CI=1` writes `playwright-report/index.html`.
3. Run `npm run check`. It must pass.
4. Push the branch and watch the first run pass. Then, on a scratch branch, check that a fake secret fails the gitleaks step and that a failing Playwright test uploads the report. This needs Jeff's go-ahead to push.
