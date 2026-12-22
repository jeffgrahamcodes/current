# Current

## Where to find things

* `docs/spec.md`: what Current is and does today: the problem, the constraints, the success criteria, the requirements, and the design. Read it first.
* `docs/changes/<branch>/`: one folder for each change, named after its git branch, with the change's `intent.md` (what the change is for and its success criteria) and `plan.md` (how it gets built). Read only the current branch's folder (`git branch --show-current`). The other folders are history, and `spec.md` already describes what they built.
* `docs/TECH_STACK.md`: the stack, the commands, and the checks
* `docs/STANDARDS.md`: the coding standards, for any code or tests you write
* `.claude/skills/brand/SKILL.md` (the `brand` skill): the look and the tone, for any UI work or scholar-facing text
* `.claude/agents/`: two subagents, both on Sonnet. `reviewer` reviews a branch against `docs/REVIEW.md` and only reads. `ui-check` checks the running app (`npm run build`, then `npm run serve`) in the browser against the `brand` skill and `docs/spec.md`, and saves its screenshots in `.playwright-mcp/`.
* `docs/STATUS.md`: what's done so far

## Working rules

* Read `docs/spec.md` before planning any change, then the current change's `intent.md` and `plan.md`, and no other change's folder.
* Write a short plan and get approval before changing code, unless the change is a typo fix. The plan goes in `docs/changes/<branch>/plan.md`, after the change's `intent.md`, and names the success criteria it serves.
* Write the tests for a success criterion before the code that meets it.
* Don't change a success criterion to make a test pass. If a criterion is wrong, propose the change and wait for approval.
* If a request conflicts with `docs/spec.md`, and the current change's `intent.md` doesn't call for that, stop and ask.
* Scholar-facing text follows the tone and reading level in `docs/spec.md` (section 1.5 and R-38). Check it against the `brand` skill for tone.
* When a change is done, update `docs/spec.md` so it describes the product as it then stands.
* At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md` to improve the harness.

## Checks and tests

* Run `npm run check` before calling a piece of work done. It must pass.
* It checks the formatting (Prettier, ruff format), the lint rules (ESLint, ruff check, and no function over a cyclomatic complexity of 15), the types (tsc, ty), and secrets (gitleaks), then runs `npm test`. It runs every step even if one fails, ends with a pass or FAIL line for each, and exits with an error if any failed.
* `npm run check:quick` runs the same checks without the Playwright tests, for a faster run while you work. `npm run format` fixes the formatting.
* Fix what a check finds in the code, not in its rules. A rule that doesn't suit the project goes to Jeff before it's turned off or loosened, and so does a disable or ignore comment on a single line.
* `npm test` runs every pytest, Vitest, and Playwright test, keeps going after a runner fails, ends with a pass or FAIL line for each runner, and exits with an error if any test failed. A stray `.only` fails the run, and so does unit test coverage under 80%.
* A Playwright test that acts while the page is busy, such as during a Check near its 4.5-second limit or while a dialog closes, does its slow setup first (imports, building a save code), then waits for what the page shows, never for a set time. Before calling it done, run it 20 times: `npm run test:e2e -- e2e/<file> -g "<test name>" --repeat-each=20`. Two tests have broken this way: one moved on before a dialog finished closing, and one built a save code after its Check had started and ran out of time.
* They need `npm install` (which copies Pyodide into `game/pyodide/`), uv, and Google Chrome, and `npm run check` also needs gitleaks (`brew install gitleaks`). Playwright builds `dist/` and starts its own server.
* `npm install` also installs a git pre-commit hook (`lefthook.yml`). It formats the staged files and adds the fixes to the commit, then runs the lint, type, and secret checks, but not the tests. If it stops a commit, fix what it found.
* In Claude Code, the hooks in `.claude/settings.json` run `npm run check:quick` when you finish a turn and send a failure back once for you to fix. They also block edits to `.env` files and shell commands that name one, keep the reviewer subagent to shell commands that read, and keep ui-check to the browser tools its agent file lists and its browser files in `.playwright-mcp/`. If one needs a change, ask Jeff.

Update `docs/STATUS.md` when you finish a piece of work.
