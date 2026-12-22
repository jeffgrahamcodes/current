// The Claude Code PreToolUse hook that keeps Claude from changing .env files, which hold local secrets.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function toolCall(toolName, toolInput) {
  const input = JSON.stringify({ hook_event_name: "PreToolUse", tool_name: toolName, tool_input: toolInput });
  return spawnSync("node", ["scripts/claude-hooks/protect-env.mjs"], { input, encoding: "utf8" });
}

describe("protect-env", () => {
  it.each([
    ["Edit", { file_path: "/repo/.env" }],
    ["Write", { file_path: "/repo/.env" }],
    ["Write", { file_path: "/repo/.env.local" }],
    ["Edit", { file_path: "/repo/game/.env.production" }],
    ["NotebookEdit", { notebook_path: "/repo/.env" }],
  ])("blocks %s on %o", (toolName, toolInput) => {
    const result = toolCall(toolName, toolInput);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain(".env");
  });

  it.each([
    ["Edit", { file_path: "/repo/.env.example" }],
    ["Write", { file_path: "/repo/.envrc" }],
    ["Edit", { file_path: "/repo/game/js/environment.js" }],
    ["Write", { file_path: "/repo/docs/env.md" }],
  ])("allows %s on %o", (toolName, toolInput) => {
    const result = toolCall(toolName, toolInput);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
  });

  it.each([
    "echo KEY=1 > .env",
    "echo KEY=1>>.env",
    "cat .env",
    "cp .env.example .env",
    "sed -i '' 's/a/b/' config/.env.production",
    'rm "$HOME/.env"',
    "cp .env{,.bak}",
  ])("blocks the shell command %s", (command) => {
    const result = toolCall("Bash", { command });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain(".env");
  });

  it.each(["cat .env.example", "npm run check:quick", "ls -a", "grep -r dotenv game", "git add .envrc", "echo $ENV"])(
    "allows the shell command %s",
    (command) => {
      const result = toolCall("Bash", { command });
      expect(result.status).toBe(0);
      expect(result.stderr).toBe("");
    },
  );
});
