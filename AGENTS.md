# Current

## Where to find things

* `docs/intent.md`: what we're building, the problem, the constraints, and the success criteria
* `docs/TECH_STACK.md`: the stack and the commands
* `.claude/skills/brand/SKILL.md` (the `brand` skill): the look and the tone, for any UI work or scholar-facing text
* `docs/STATUS.md`: what's done so far

## Working rules

* Read `docs/intent.md` before planning any change. Each plan names the success criteria it serves.
* Write a short plan and get approval before changing code, unless the change is a typo fix.
* Write the tests for a success criterion before the code that meets it.
* Don't change a success criterion to make a test pass. If a criterion is wrong, propose the change and wait for approval.
* If a request conflicts with `docs/intent.md`, stop and ask.
* Scholar-facing text follows the tone and reading level in `docs/intent.md`. Check it against the `brand` skill for tone.

## Tests

* Run `npm test` before calling a piece of work done. It must pass.
* It runs every pytest, Vitest, and Playwright test, keeps going after a runner fails, ends with a pass or FAIL line for each runner, and exits with an error if any test failed. A stray `.only` fails the run.
* It needs `npm install` (which copies Pyodide into `game/pyodide/`), uv, and Google Chrome. Playwright builds `dist/` and starts its own server.

Update `docs/STATUS.md` when you finish a piece of work.