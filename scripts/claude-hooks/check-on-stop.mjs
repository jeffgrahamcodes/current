// Claude Code Stop hook: when Claude finishes a turn, runs the command it's given (npm run check:quick in
// .claude/settings.json). If the command fails, it blocks the stop and sends the output back for Claude to fix.
// When Claude is already going on because this hook blocked, it lets Claude stop, so it can't loop.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { stripVTControlCharacters } from "node:util";

const BLOCK_STOP = 2;
const MAX_OUTPUT = 20000;

const command = process.argv[2];
const { stop_hook_active: alreadyBlocked } = JSON.parse(readFileSync(0, "utf8"));
if (alreadyBlocked) process.exit(0);

const { status, stdout } = spawnSync(`${command} 2>&1`, {
  shell: true,
  encoding: "utf8",
  cwd: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(),
  env: { ...process.env, NO_COLOR: "1" },
  maxBuffer: 64 * 1024 * 1024,
});
if (status === 0) process.exit(0);

process.stderr.write(
  `\`${command}\` failed when you finished your turn. Fix what it found, then run it again.\n\n${lastPart(stdout)}`,
);
process.exit(BLOCK_STOP);

// The summary of pass and FAIL lines comes last, so a long output keeps its end.
function lastPart(output) {
  const text = stripVTControlCharacters(output ?? "");
  if (text.length <= MAX_OUTPUT) return text;
  return `(The start of the output is cut. Run the command to see all of it.)\n...${text.slice(-MAX_OUTPUT)}`;
}
