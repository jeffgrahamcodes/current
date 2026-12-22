// Claude Code PreToolUse hook: keeps the files that ui-check's browser writes inside .playwright-mcp/, which git
// ignores. The Playwright tools that ui-check uses (.claude/agents/ui-check.md, through its own "browser" server)
// take a filename and can write anywhere in the project, so without this a screenshot could land on top of code.
import { readFileSync } from "node:fs";
import path from "node:path";

const BLOCK_TOOL_CALL = 2;
const BROWSER_TOOL = /^mcp__browser__/;
const OUTPUT_FOLDER = ".playwright-mcp";

const { tool_name: toolName, tool_input: toolInput, cwd } = JSON.parse(readFileSync(0, "utf8"));
const filename = toolInput?.filename;
if (BROWSER_TOOL.test(toolName) && filename !== undefined && !isInOutputFolder(filename)) {
  process.stderr.write(
    `Blocked: ${filename} is outside ${OUTPUT_FOLDER}/. ui-check saves screenshots and other browser files only in ` +
      `${OUTPUT_FOLDER}/, which git ignores (scripts/claude-hooks/browser-output.mjs). ` +
      `Give a file name that starts with ${OUTPUT_FOLDER}/, such as ${OUTPUT_FOLDER}/start-first-light.png.`,
  );
  process.exit(BLOCK_TOOL_CALL);
}

// Playwright resolves a relative file name against the project folder.
function isInOutputFolder(name) {
  const project = process.env.CLAUDE_PROJECT_DIR ?? cwd ?? process.cwd();
  const folder = path.resolve(project, OUTPUT_FOLDER);
  return path.resolve(project, name).startsWith(folder + path.sep);
}
