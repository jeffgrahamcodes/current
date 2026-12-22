// Claude Code PreToolUse hook: keeps ui-check's browser server to the tools named in the tools list of
// .claude/agents/ui-check.md. Claude Code gives a subagent every tool of an MCP server set in its own file, whatever
// its tools list says, and @playwright/mcp has no option to leave one out. That let ui-check call
// browser_run_code_unsafe, which runs any JavaScript in the Playwright server process. If the list can't be read,
// every browser tool is blocked.
import { readFileSync } from "node:fs";
import path from "node:path";

const BLOCK_TOOL_CALL = 2;
const BROWSER_TOOL = /^mcp__browser__/;
const AGENT_FILE = ".claude/agents/ui-check.md";

const { tool_name: toolName, cwd } = JSON.parse(readFileSync(0, "utf8"));
if (BROWSER_TOOL.test(toolName)) {
  const listed = listedTools(agentFile());
  if (!listed.includes(toolName)) {
    const reason = listed.length
      ? `${toolName} isn't in ui-check's tools list in ${AGENT_FILE}`
      : `${toolName} is blocked, since the tools list in ${AGENT_FILE} couldn't be read`;
    process.stderr.write(
      `Blocked: ${reason} (scripts/claude-hooks/browser-tools.mjs). Do each step with a browser tool on that list, ` +
        "such as browser_click, browser_type, browser_emulate_media, and browser_take_screenshot. If the check needs " +
        "a tool that isn't listed, say so in your report.",
    );
    process.exit(BLOCK_TOOL_CALL);
  }
}

function agentFile() {
  const project = process.env.CLAUDE_PROJECT_DIR ?? cwd ?? process.cwd();
  try {
    return readFileSync(path.join(project, AGENT_FILE), "utf8");
  } catch {
    return "";
  }
}

// The frontmatter's tools list, written as "a, b, c" on one line or as a YAML list under the key.
function listedTools(agent) {
  const frontmatter = agent.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
  const inline = frontmatter.match(/^tools:[ \t]*(\S.*)$/m)?.[1];
  if (inline) return inline.split(",").map((name) => name.trim());
  const block = frontmatter.match(/^tools:[ \t]*\n((?:[ \t]+- .*\n?)*)/m)?.[1] ?? "";
  return [...block.matchAll(/- (.+)/g)].map((match) => match[1].trim());
}
