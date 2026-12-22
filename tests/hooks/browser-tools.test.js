// The Claude Code PreToolUse hook that keeps ui-check's browser server to the tools its agent file lists.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const AGENT_FILE = ".claude/agents/ui-check.md";

function toolCall(toolName, toolInput = {}, project = process.cwd()) {
  const input = JSON.stringify({ hook_event_name: "PreToolUse", tool_name: toolName, tool_input: toolInput });
  const env = { ...process.env, CLAUDE_PROJECT_DIR: project };
  return spawnSync("node", ["scripts/claude-hooks/browser-tools.mjs"], { input, encoding: "utf8", env });
}

function projectWithAgentFile(content) {
  const project = mkdtempSync(path.join(tmpdir(), "browser-tools-"));
  if (content !== undefined) {
    mkdirSync(path.join(project, ".claude/agents"), { recursive: true });
    writeFileSync(path.join(project, AGENT_FILE), content);
  }
  return project;
}

describe("browser-tools", () => {
  it.each([
    "mcp__browser__browser_navigate",
    "mcp__browser__browser_take_screenshot",
    "mcp__browser__browser_click",
    "mcp__browser__browser_type",
    "mcp__browser__browser_emulate_media",
    "mcp__browser__browser_evaluate",
  ])("lets ui-check use %s, which its agent file lists", (toolName) => {
    const result = toolCall(toolName);
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  it.each([
    ["mcp__browser__browser_run_code_unsafe", { code: "async (page) => page.title()" }],
    ["mcp__browser__browser_run_code_unsafe", { filename: ".playwright-mcp/steps.js" }],
    ["mcp__browser__browser_file_upload", { paths: ["docs/spec.md"] }],
    ["mcp__browser__browser_drag", { startTarget: "e1", endTarget: "e2" }],
    ["mcp__browser__browser_drop", { target: "e1", paths: ["docs/spec.md"] }],
    ["mcp__browser__browser_localstorage_set", { key: "current.v1", value: "{}" }],
  ])("blocks %s, which its agent file leaves out", (toolName, toolInput) => {
    const result = toolCall(toolName, toolInput);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain(toolName);
    expect(result.stderr).toContain(AGENT_FILE);
  });

  it.each(["mcp__playwright__browser_run_code_unsafe", "Bash", "Read"])("leaves %s alone", (toolName) => {
    const result = toolCall(toolName);
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  describe("with another agent file", () => {
    const projects = [];
    afterAll(() => projects.forEach((project) => rmSync(project, { recursive: true, force: true })));

    function callIn(content, toolName) {
      const project = projectWithAgentFile(content);
      projects.push(project);
      return toolCall(toolName, {}, project);
    }

    it("reads a tools list written on one line", () => {
      const agent = "---\nname: ui-check\ntools: Read, mcp__browser__browser_navigate\n---\n\nChecks the app.\n";
      expect(callIn(agent, "mcp__browser__browser_navigate").status).toBe(0);
      expect(callIn(agent, "mcp__browser__browser_click").status).toBe(2);
    });

    it("blocks every browser tool when the agent file is missing", () => {
      const result = callIn(undefined, "mcp__browser__browser_navigate");
      expect(result.status).toBe(2);
      expect(result.stderr).toContain(AGENT_FILE);
    });

    it("blocks every browser tool when the agent file has no tools list", () => {
      const result = callIn("---\nname: ui-check\n---\n\nChecks the app.\n", "mcp__browser__browser_navigate");
      expect(result.status).toBe(2);
      expect(result.stderr).toContain(AGENT_FILE);
    });
  });
});
