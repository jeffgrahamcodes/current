# Current

A browser story game that teaches Python to ninth graders at Digital Pioneers Academy. Scholars restore the neighborhood tech center after a storm, one chapter per unit of the DPA High School CS Scope and Sequence. Python runs in the browser through Pyodide, so there's nothing to install, no server, and no accounts.

Version 1 is Chapter 1, "Open the Doors" (variables, input, print, and converting between text and numbers), plus the engine that runs chapters. The scholar playtest is in January 2027. See `docs/STATUS.md` for progress.

## Setup

Needs Node, [uv](https://docs.astral.sh/uv/), Google Chrome (Playwright runs the installed Chrome), and, for `npm run check`, gitleaks (`brew install gitleaks`).

```sh
npm install   # also copies Pyodide 0.26.4 into game/pyodide/ and installs the git pre-commit hook
npm run dev   # serves game/ with Vite
```

uv installs Python 3.12 and the test and check tools on the first `uv run`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Serves `game/` with Vite. It doesn't send the real headers, and its warnings about Pyodide's dynamic imports are harmless. |
| `npm run build` | Copies the game and Pyodide to `dist/` and prints a size report. |
| `npm run serve` | Serves `dist/` at http://127.0.0.1:4173 with the headers from `vercel.json`, including the CSP. |
| `npm test` | Runs pytest, Vitest, and Playwright, keeps going if one fails, and prints a pass or FAIL line for each. Fails if unit test coverage is under 80%. |
| `npm run test:py` / `test:js` / `test:e2e` | Runs one runner. |
| `npm run check` | Checks formatting, lint rules, types, and secrets, then runs `npm test`. Keeps going if one fails and prints a pass or FAIL line for each. Run it before calling work done. |
| `npm run check:quick` | The same checks without the Playwright tests. |
| `npm run format` | Fixes the formatting with Prettier and ruff. |

Playwright builds `dist/` and starts its own server. Set `BASE_URL` to run the same tests against a deployed preview.

## Hooks, subagents, and CI

- **Git pre-commit** (`lefthook.yml`): formats the staged files, then runs ESLint, ruff check, tsc, ty, and gitleaks. No tests, so a commit takes about a second. `git commit --no-verify` skips it.
- **Claude Code** (`.claude/settings.json`): runs `npm run check:quick` when Claude finishes a turn and sends a failure back once, and blocks Claude from editing `.env` files.
- **Claude Code subagents** (`.claude/agents/`): `reviewer` reviews a branch against `docs/REVIEW.md` and only reads. `ui-check` checks the running app in the browser against the brand and the spec, and saves its screenshots in `.playwright-mcp/`.
- **CI** (`.github/workflows/ci.yml`): on every push, gitleaks scans the git history, then `npm run check:quick` runs. CI leaves out the Playwright tests, so run `npm run check` locally to cover them.

## Layout

```
game/          the game: index.html, js/, css/, worker/ (Pyodide), checker/checker.py
  chapters/    one JSON file per chapter: lessons, checkpoints, answer sets, hints
  text/        Keeper lines and UI labels
tests/         pytest (checker, chapter content) and Vitest (game logic)
e2e/           Playwright tests in Chrome
scripts/       build, serve, test, check, copy-pyodide, and the Claude Code hooks
docs/          spec, changes/ (each change's intent and plan), tech stack, status, review policy
```

A new chapter is data, not code: a JSON file in `game/chapters/` and a line in `game/chapters/index.json`.

## Hosting

The build is static files, meant for Vercel with the headers in `vercel.json`, and Render as the backup if a school filter blocks Vercel. Every request, Pyodide included, stays on the game's own site.

## Docs

- `docs/spec.md`: what Current is and does: the problem, constraints, success criteria (INT-01 to INT-09), requirements, and design. Start here.
- `docs/changes/<branch>/`: each change's `intent.md` and `plan.md`. Version 1's are in `docs/changes/mvp/`.
- `docs/TECH_STACK.md`: the stack and commands in detail.
- `docs/STATUS.md`: what's done.
- `AGENTS.md`: working rules for coding agents.
- The `brand` skill in `.claude/skills/brand/`: colors, fonts, and tone.
