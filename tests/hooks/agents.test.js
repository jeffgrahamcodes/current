// The project's Claude Code subagents in .claude/agents/: the model each one runs on and the tools it gets.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const EDITING_TOOLS = ["Edit", "Write", "NotebookEdit"];
const BROWSER_TOOLS = [
  "navigate",
  "navigate_back",
  "snapshot",
  "find",
  "take_screenshot",
  "click",
  "type",
  "press_key",
  "hover",
  "select_option",
  "fill_form",
  "resize",
  "wait_for",
  "emulate_media",
  "evaluate",
  "console_messages",
  "network_requests",
  "network_request",
  "handle_dialog",
  "tabs",
  "close",
].map((name) => `mcp__browser__browser_${name}`);

function frontmatter(agent) {
  const text = readFileSync(`.claude/agents/${agent}.md`, "utf8");
  return text.match(/^---\n([\s\S]*?)\n---\n/)[1];
}

function setting(agent, key) {
  return frontmatter(agent)
    .match(new RegExp(`^${key}:(.*)$`, "m"))?.[1]
    .trim();
}

// A list setting is either "a, b, c" on one line or a YAML list on the lines after the key.
function listSetting(agent, key) {
  const inline = setting(agent, key);
  if (inline) return inline.split(/,\s*/);
  const block = frontmatter(agent).match(new RegExp(`^${key}:\\n((?:[ \\t]+- .*\\n?)*)`, "m"))?.[1] ?? "";
  return [...block.matchAll(/- (.+)/g)].map((match) => match[1].trim());
}

// The commands .claude/settings.json runs before a call to the named tool.
function hookCommands(toolName) {
  const { PreToolUse } = JSON.parse(readFileSync(".claude/settings.json", "utf8")).hooks;
  const matching = PreToolUse.filter((entry) => new RegExp(entry.matcher).test(toolName));
  return matching.flatMap((entry) => entry.hooks.map((hook) => hook.command));
}

describe("reviewer", () => {
  it("runs on Sonnet", () => {
    expect(setting("reviewer", "model")).toBe("sonnet");
  });

  it("reads files and runs shell commands, with no tool that edits a file", () => {
    expect(listSetting("reviewer", "tools").sort()).toEqual(["Bash", "Glob", "Grep", "Read"]);
    expect(listSetting("reviewer", "disallowedTools")).toEqual(expect.arrayContaining(EDITING_TOOLS));
  });

  it("is the agent the read-only hook acts on, and settings.json runs that hook on every Bash call", () => {
    expect(setting("reviewer", "name")).toBe("reviewer");
    expect(hookCommands("Bash")).toEqual(
      expect.arrayContaining([expect.stringContaining("scripts/claude-hooks/readonly-reviewer.mjs")]),
    );
  });
});

describe("ui-check", () => {
  it("runs on Sonnet", () => {
    expect(setting("ui-check", "model")).toBe("sonnet");
  });

  it("reads files and uses the browser, with no shell and no tool that edits a file", () => {
    const tools = listSetting("ui-check", "tools");
    expect(tools).toEqual(expect.arrayContaining(["Read", "mcp__browser__browser_take_screenshot"]));
    const others = tools.filter((tool) => !["Read", "Grep", "Glob"].includes(tool) && !BROWSER_TOOLS.includes(tool));
    expect(others).toEqual([]);
    expect(listSetting("ui-check", "disallowedTools")).toEqual(expect.arrayContaining(["Bash", ...EDITING_TOOLS]));
  });

  it("can call only the browser tools its list names, through the hook settings.json runs on them", () => {
    expect(hookCommands("mcp__browser__browser_run_code_unsafe")).toEqual(
      expect.arrayContaining([expect.stringContaining("scripts/claude-hooks/browser-tools.mjs")]),
    );
  });

  it("starts with the brand skill loaded", () => {
    expect(listSetting("ui-check", "skills")).toContain("brand");
  });

  it("keeps what its browser writes in .playwright-mcp/, which git ignores", () => {
    expect(frontmatter("ui-check")).toMatch(/"--output-dir",\s*"\.playwright-mcp"/);
    expect(readFileSync(".claude/agents/ui-check.md", "utf8")).toContain('filename: ".playwright-mcp/');
    const ignored = spawnSync("git", ["check-ignore", "--quiet", ".playwright-mcp/start-first-light.png"]);
    expect(ignored.status).toBe(0);
    expect(hookCommands("mcp__browser__browser_take_screenshot")).toEqual(
      expect.arrayContaining([expect.stringContaining("scripts/claude-hooks/browser-output.mjs")]),
    );
  });
});
