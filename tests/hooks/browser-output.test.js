// The Claude Code PreToolUse hook that keeps the files ui-check's browser writes inside .playwright-mcp/.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const PROJECT = "/repo";

function toolCall(toolName, toolInput) {
  const input = JSON.stringify({ hook_event_name: "PreToolUse", tool_name: toolName, tool_input: toolInput });
  const env = { ...process.env, CLAUDE_PROJECT_DIR: PROJECT };
  return spawnSync("node", ["scripts/claude-hooks/browser-output.mjs"], { input, encoding: "utf8", env });
}

describe("browser-output", () => {
  it.each([
    ["mcp__browser__browser_take_screenshot", { filename: ".playwright-mcp/start-first-light.png", scale: "css" }],
    ["mcp__browser__browser_take_screenshot", { filename: "/repo/.playwright-mcp/lesson-1-dark.png" }],
    ["mcp__browser__browser_take_screenshot", { scale: "css" }],
    ["mcp__browser__browser_snapshot", {}],
    ["mcp__browser__browser_evaluate", { function: "() => document.title" }],
    ["mcp__browser__browser_navigate", { url: "http://127.0.0.1:4173" }],
  ])("lets %s run with %o", (toolName, toolInput) => {
    const result = toolCall(toolName, toolInput);
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  it.each([
    ["mcp__browser__browser_take_screenshot", { filename: "start-first-light.png" }],
    ["mcp__browser__browser_take_screenshot", { filename: "game/css/current.css" }],
    ["mcp__browser__browser_evaluate", { function: "() => 1", filename: "game/js/app.js" }],
    ["mcp__browser__browser_snapshot", { filename: "docs/spec.md" }],
    ["mcp__browser__browser_console_messages", { filename: ".playwright-mcp/../AGENTS.md" }],
    ["mcp__browser__browser_network_requests", { filename: "/tmp/requests.txt" }],
    ["mcp__browser__browser_find", { text: "Start", filename: ".playwright-mcp-other/find.txt" }],
  ])("blocks %s from writing %o", (toolName, toolInput) => {
    const result = toolCall(toolName, toolInput);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain(".playwright-mcp/");
  });

  it("leaves other servers' tools alone", () => {
    const result = toolCall("mcp__playwright__browser_take_screenshot", { filename: "anywhere.png" });
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
  });
});
