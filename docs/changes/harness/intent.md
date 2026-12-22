# Intent: harness

## What this change is for

Current has tests, but nothing checks formatting, lint rules, types, secrets, or test coverage. This change adds one command, `npm run check`, that runs all of them and fails if any of them fails, so Jeff and coding agents get the same answer before a change merges. It also adds hooks that run the checks without being asked: a git pre-commit hook, and Claude Code hooks that check Claude's work when it finishes a turn and keep it out of `.env`. And it adds CI, which runs the same checks on every push.

## Success criteria

- H-01: `npm run check` runs every check below, keeps going when one fails, ends with a pass or FAIL line for each, and exits with an error if any failed.
- H-02: Prettier checks the formatting of the frontend files, and ESLint checks them with the recommended JavaScript and TypeScript rules. React Hooks and accessibility rules: see decision 1 in `plan.md`.
- H-03: `ruff format` and `ruff check` pass on the Python code: the checker and the pytest tests.
- H-04: No function has a cyclomatic complexity over 15, checked by ESLint's `complexity` rule and ruff's C901 rule.
- H-05: `tsc` passes on the frontend and `ty` passes on the Python code.
- H-06: gitleaks finds no secrets in the repo. The git-ignored `.env` is allowed.
- H-07: `npm test` passes, with unit test coverage of at least 80%. What the 80% covers: see decision 3 in `plan.md`.
- H-08: `npm run check:quick` runs the same checks without the Playwright tests.
- H-09: `npm run format` fixes the formatting.
- H-10: The checks pass without turning off or loosening a rule. A rule that doesn't suit the project goes to Jeff first.
- H-11: `AGENTS.md` says to run `npm run check`.
- H-12: A lefthook pre-commit hook, installed by `npm install`, formats the staged files and adds the fixes to the commit, then runs the lint rules, the types, and gitleaks. It leaves out the tests, so it stays quick, and it stops the commit if any of them fails. What it runs: see decision 8 in `plan.md`.
- H-13: A Claude Code Stop hook runs `npm run check:quick` when Claude finishes a turn. If it fails, the hook blocks the stop once and sends the failure back to Claude to fix. The next time Claude stops, the hook lets it, so it can't loop.
- H-14: A Claude Code hook blocks any edit to `.env`. Which files and tools it covers: see decisions 6 and 7 in `plan.md`.
- H-15: A GitHub Actions workflow, `.github/workflows/ci.yml`, runs one job, `check`, on every push to any branch. It runs gitleaks across the repo first, so a leaked secret fails the run straight away, then installs Node and uv and runs `npm run check` with the Google Chrome already on GitHub's runner. If the run fails, it uploads the Playwright report. It uses no secrets.
