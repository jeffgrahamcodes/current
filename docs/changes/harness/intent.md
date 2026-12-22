# Intent: harness

## What this change is for

Current has tests, but nothing checks formatting, lint rules, types, secrets, or test coverage. This change adds one command, `npm run check`, that runs all of them and fails if any of them fails, so Jeff and coding agents get the same answer before a change merges.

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
