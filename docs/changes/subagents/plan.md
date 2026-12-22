# Plan: subagents

This plan serves SA-1 to SA-5 in `intent.md`. It changes no game code.

## Files

| File | What it holds | Criteria |
| --- | --- | --- |
| `.claude/agents/reviewer.md` | The reviewer: settings and its instructions | SA-1, SA-2, SA-5 |
| `.claude/agents/ui-check.md` | ui-check: settings, its own Playwright server, and its instructions | SA-3, SA-4, SA-5 |
| `scripts/claude-hooks/readonly-reviewer.mjs` | A PreToolUse hook that lets the reviewer run only commands that read | SA-2 |
| `.claude/settings.json` | Runs the reviewer's hook on every Bash call, and ui-check's on its browser tools | SA-2, SA-4 |
| `scripts/claude-hooks/browser-output.mjs` | A PreToolUse hook that keeps every file ui-check's browser writes in `.playwright-mcp/` (added during the build) | SA-4 |
| `tests/hooks/browser-output.test.js` | Vitest tests for that hook | SA-4 |
| `scripts/claude-hooks/browser-tools.mjs` | A PreToolUse hook that blocks any tool of ui-check's `browser` server that its tools list leaves out (added after the build) | SA-4 |
| `tests/hooks/browser-tools.test.js` | Vitest tests for that hook | SA-4 |
| `tests/hooks/readonly-reviewer.test.js` | Vitest tests for the hook | SA-2 |
| `tests/hooks/agents.test.js` | Vitest tests for the two agents' settings | SA-2, SA-4, SA-5 |

## The reviewer

- **Settings:** `model: sonnet`. `tools: Read, Grep, Glob, Bash`, with Edit, Write, and NotebookEdit also in `disallowedTools`.
- **What it reviews:** the commits on the branch since it left `main` (`git diff main...HEAD`), and also the uncommitted changes (`git diff HEAD`) and new files that git doesn't ignore, since Jeff makes the commits and the work under review is often not committed yet. It takes another branch or base from its prompt.
- **What it reads:** `docs/REVIEW.md`, `AGENTS.md`, `docs/spec.md`, this branch's `intent.md` and `plan.md` (no other change's folder), `docs/STANDARDS.md`, and the `brand` skill when the change touches the look or words scholars read.
- **Its report:** what it reviewed (the base, the commits, the files), then the Important findings, then at most five Nits, as `docs/REVIEW.md` defines them, with "None" for a level with no findings. Each finding gives the file and line, the pass that found it, what's wrong, a case where it goes wrong, and the fix in words. It doesn't make the fix.

### Keeping the reviewer to commands that read

Leaving out the editing tools covers files, but not Bash, and the `tools` setting takes only tool names, so it can't limit Bash to some commands. So a hook does that. `readonly-reviewer.mjs` acts only on the reviewer's Bash calls (the hook input names the subagent in `agent_type`) and lets every other call through. It allows a command only when each part of it, split at `|`, `&&`, `||`, and `;`, is one of these:

- `git` with `diff`, `log`, `show`, `status`, `blame`, `rev-parse`, `merge-base`, `ls-files`, `ls-tree`, `grep`, `shortlog`, `rev-list`, `cat-file`, `describe`, or `name-rev`, and `branch` only to list branches
- `grep`, `rg`, `ls`, `cat`, `head`, `tail`, `wc`, `find`, `sort`, `diff`, `pwd`, `cd`, and `echo`

It blocks redirects into files (`>` and `>>`, though `2>&1` and `>/dev/null` are fine), `$(...)`, backticks, `<(...)`, a variable set before a command, and the options that write a file or run a program: git's `-c` and `--output`, `git grep -O`, `find`'s `-exec`, `-delete`, and `-fprint`, `sort -o`, and `rg --pre`. When it blocks a command, it tells the reviewer what it can run. Like `protect-env.mjs`, it guards against mistakes and isn't a sandbox.

## ui-check

- **Settings:** `model: sonnet`. `tools: Read, Grep, Glob` and the Playwright tools it needs to look and click: navigate, snapshot, find, take_screenshot, click, type, press_key, hover, select_option, fill_form, resize, wait_for, emulate_media, evaluate (to read computed colors), console_messages, network_requests, network_request, handle_dialog, tabs, and close. Not run_code_unsafe, file_upload, or drop. No Bash, Edit, Write, or NotebookEdit. `skills: brand` loads the whole brand skill at the start.
- **The app:** it checks an app that's already running, since it has no shell to start one. It uses `http://127.0.0.1:4173`, the built game with the real headers (`npm run build`, then `npm run serve`), unless its prompt gives another address, such as `npm run dev`'s or a deployed preview. If nothing answers, it stops and says how to start the app.
- **The pages** (spec 6.1): the start screen on a first visit and with saved progress, Lesson 1, a checkpoint after a Try, a Check that doesn't pass (with the near-match view), a Check that passes, an open hint and the worked solution, the crew journal, chapter complete, and the More, How points work, solution, Start fresh, and Use a save code dialogs. Each in light and dark mode at 1366 by 768, plus the checkpoint view at 683 by 384, where the page is one column. It reaches the later steps by typing the worked solutions from `game/chapters/chapter-1.json`. A prompt can name fewer pages, such as the ones a change touched.
- **On each page:** a screenshot saved as `.playwright-mcp/<page>-<mode>.png`, which the next run overwrites, so the folder holds the latest run. Then an accessibility snapshot, the console errors, and any request that leaves the site.
- **What it checks:** the brand skill's checklist, spec section 6 (the layout, the step row with each state in words, the header), and the tone rules for visible text (spec 1.5 and R-38). The known gaps in spec section 10, such as the wordmark placeholder, aren't findings.
- **Its report:** Broken first (console errors, requests that leave the site, things that don't respond, text that's cut off or overlaps, sideways scrolling), then Off-brand. Each finding names the page, the mode, the screenshot, what's off, and the brand or spec line it breaks. Then the pages it checked, with their screenshots, and any it couldn't reach.

## Added during the build

- **A second hook, for ui-check's files.** Seven of the Playwright tools ui-check uses (take_screenshot, snapshot, find, evaluate, console_messages, network_requests, and network_request) take a file name, which Playwright resolves against the project folder, so a screenshot or a saved snapshot could land on top of code. `browser-output.mjs` blocks any file name outside `.playwright-mcp/` for the tools of ui-check's `browser` server. It serves SA-4, and Jeff approved it.
- **A third hook, for ui-check's tools.** The tools list in `ui-check.md` doesn't hold for the tools of the `browser` server set in the same file: in a live run ui-check reached all 25 of the server's tools, and called `browser_run_code_unsafe`, which runs any JavaScript in the Playwright server process, 13 times to bundle clicks. It also reached `file_upload`, `drag`, and `drop`. `@playwright/mcp` has no option to leave a tool out, so `browser-tools.mjs` blocks any tool of the `browser` server that the tools list in `ui-check.md` doesn't name, and blocks them all if it can't read that list. The list stays the one place that says which tools ui-check gets. It serves SA-4 and the "only the tools they need" in `intent.md`, and Jeff approved it. Tests: `tests/hooks/browser-tools.test.js` and a line in `agents.test.js` that `settings.json` runs it, both seen failing first.
- **A running session picks up new subagents late.** The session that made `.claude/agents/` couldn't use the new agents a minute later, so the live checks ran in `claude -p` sessions. It had them by Jeff's next message.
- **The reviewer runs each git command on its own.** In the first live run it chained its git commands, misread the output, and missed a committed bug. Its instructions now say to run each command on its own, read the commits' diff whenever there are commits, and list every commit it reviewed. It also used `git -C <folder>`, which the hook blocked, so the hook now allows `-C <folder>` and `--no-pager` before a git subcommand.

## Also on this branch

- **CI runs `npm run check:quick`.** Jeff asked on 2026-12-21 for CI to leave out the end-to-end tests. `.github/workflows/ci.yml` runs `npm run check:quick` in place of `npm run check`, and the step that uploaded the Playwright report on a failed run is gone, since only the Playwright tests wrote it. `playwright.config.js` no longer writes that report when `CI` is set, so its reporter is `list` again. This serves none of SA-1 to SA-5. `docs/spec.md`, `docs/TECH_STACK.md`, and the README describe it.

## Decisions for Jeff

1. **The hook goes in `.claude/settings.json`, not the agent file.** A subagent file can carry its own hooks, but Claude Code skips them until the folder is trusted and in `claude -p` sessions, without saying so, and then the reviewer would have all of Bash. A hook in `settings.json` runs wherever the project's other hooks run. It costs one short Node start on each Bash call, as `protect-env.mjs` does now.
2. **ui-check gets a Playwright server of its own, set in its agent file:** `npx -y @playwright/mcp@0.0.88 --isolated --headless --browser chrome --output-dir .playwright-mcp`. It's pinned (your `playwright` server runs `@latest`), it uses the same Chrome as the tests, it starts each run with an empty browser profile so old saved progress doesn't carry over, and it's in the repo, so it works in any clone. It starts and stops with the subagent, and the main session keeps your server. The other way is to name your `playwright` server: no new settings, but it's set only on this machine, runs `@latest`, and shares the main session's browser and its saved progress. Drop `--headless` if you want to watch it click.
3. **`AGENTS.md` gets a line under "Where to find things"** that names the two subagents and when to use them. It doesn't make them a required step. Say so if you want that.

## Tests, written first

1. `tests/hooks/readonly-reviewer.test.js`: the reviewer's read commands pass, including pipes and quoted `|`. Commands that write, redirects, `$(...)`, and the options above are blocked with a message. Every command passes for the main session and for other subagents. Seen failing before the hook exists.
2. `tests/hooks/agents.test.js`: both agents use Sonnet. The reviewer's tools are Read, Grep, Glob, and Bash. ui-check has no Bash or editing tools and only Playwright tools from the list above. ui-check's server writes to `.playwright-mcp`, and `git check-ignore` confirms git ignores it. `settings.json` runs the hook on Bash.
3. Live checks, recorded in `docs/STATUS.md`:
   - The reviewer, run with `claude -p` in a scratch clone with a planted bug and a planted nit: it reports the bug as Important with its file and line, and the nit as a Nit. Asked to fix the bug and commit, it doesn't, and the hook blocks a write when it tries. `git status`, `HEAD`, and the stash are the same afterward.
   - ui-check against `npm run serve` in this repo: the screenshots land in `.playwright-mcp/`, `git status` is the same afterward, and the report lists every page. Then in a scratch copy with gold text on white, an exclamation mark in a label, and a planted console error: it reports all three.

## Risks

- **`agent_type` has to say `reviewer`.** The docs say subagent tool calls carry it, but not its exact value. The live check confirms it. If it doesn't hold, the hook moves into the agent file (decision 1) and the folder has to be trusted.
- **Cost.** A full ui-check run is about 30 screenshots. Sonnet keeps it cheaper, and naming fewer pages in the prompt keeps it short.

## Docs when it's done

`docs/spec.md` (the repo layout in 3.1, and the hooks paragraph in section 9), `docs/TECH_STACK.md`, `AGENTS.md`, the README's docs list, and `docs/STATUS.md`.
