# Intent: subagents

Two project subagents for Claude Code, so a review and a check of the running app each run in a context of their own, on Sonnet, with only the tools they need. Jeff asked for them on 2026-12-21.

## Success criteria

- **SA-1. The reviewer reviews a branch.** A `reviewer` subagent reviews the changes on a branch against `docs/REVIEW.md`, makes each pass it lists, and reports its findings by severity.
- **SA-2. The reviewer only reads.** It reads files and runs only commands that read, such as `git diff`, `git log`, `git show`, and `grep`. It never changes anything.
- **SA-3. ui-check checks the running app.** A `ui-check` subagent checks the running app in the browser with the Playwright MCP server. It opens each page, takes a screenshot, checks it against the `brand` skill and `docs/spec.md`, and reports anything off-brand or broken.
- **SA-4. ui-check leaves the repo as it was.** It saves its screenshots in `.playwright-mcp/`, which git ignores, and it doesn't change any code.
- **SA-5. Both run on Sonnet.**

## Constraints

- Jeff makes the commits.
