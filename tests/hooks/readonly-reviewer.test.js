// The Claude Code PreToolUse hook that lets the reviewer subagent run only shell commands that read.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function toolCall(toolName, toolInput, agentType) {
  const call = { hook_event_name: "PreToolUse", tool_name: toolName, tool_input: toolInput };
  const input = JSON.stringify(agentType ? { ...call, agent_type: agentType } : call);
  return spawnSync("node", ["scripts/claude-hooks/readonly-reviewer.mjs"], { input, encoding: "utf8" });
}

function reviewerRuns(command) {
  return toolCall("Bash", { command }, "reviewer");
}

describe("readonly-reviewer", () => {
  it.each([
    "git diff main...HEAD",
    "git diff --stat main...HEAD",
    "git log --oneline main..HEAD",
    "git show HEAD:docs/spec.md",
    "git status --porcelain",
    "git --no-pager log -3 --format='%h %s'",
    "git -C /repo log --oneline main..HEAD",
    "git -C /repo --no-pager diff HEAD",
    "git merge-base main HEAD",
    "git ls-files --others --exclude-standard",
    "git branch --show-current",
    "git branch -a",
    "git blame -L 10,20 game/js/app.js",
    "git show HEAD@{1}",
    'grep -rn "foo|bar" game',
    "rg -n 'a|b' game/js",
    "git diff main...HEAD | head -50",
    "git diff HEAD 2>&1 | tail -20",
    "git log -1 2>/dev/null",
    "cd /repo && git diff --stat",
    "find game -name '*.js' -type f",
    "ls -la docs; wc -l docs/spec.md",
    "git log --format=%an | sort | head",
    "cat docs/REVIEW.md",
    'grep -n "rm -rf" scripts/*.mjs',
  ])("lets the reviewer run %s", (command) => {
    const result = reviewerRuns(command);
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  it.each([
    "git commit -m fix",
    "git add .",
    "git checkout main",
    "git stash",
    "git reset --hard HEAD",
    "git push",
    "git branch -D old",
    "git branch new-branch",
    "git diff --output=review.txt",
    "git -c core.pager=sh log",
    "git -C /repo commit -m fix",
    "git -C /repo -c core.pager=sh log",
    "git -C",
    "git grep -O vim TODO",
    "echo fixed > game/js/app.js",
    "git diff >> notes.txt",
    "git diff > /tmp/review.txt",
    "sed -i '' 's/a/b/' game/js/app.js",
    "rm -rf dist",
    "touch notes.md",
    "npm run format",
    "find . -name '*.tmp' -delete",
    "find . -exec rm {} ;",
    'find . "-delete"',
    "find . -e{xec,} rm {} ;",
    "find . $'-delete'",
    "sort -o out.txt in.txt",
    "rg --pre sh TODO",
    "git log $(rm -rf dist)",
    'git log "$(touch x)"',
    "git log `touch x`",
    "FOO=1 git log",
    "git diff | xargs rm",
    "git diff && git commit -am fix",
    "cat <(rm x)",
    "(cd /tmp && rm x)",
    "grep 'never closed",
  ])("blocks the reviewer from running %s", (command) => {
    const result = reviewerRuns(command);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("reviewer");
    expect(result.stderr).toContain("git diff");
  });

  it.each([[undefined], ["Explore"], ["ui-check"]])("lets agent type %s run any command", (agentType) => {
    const result = toolCall("Bash", { command: "rm -rf dist" }, agentType);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
  });

  it("leaves the reviewer's other tools alone", () => {
    const result = toolCall("Read", { file_path: "/repo/docs/spec.md" }, "reviewer");
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
  });
});
