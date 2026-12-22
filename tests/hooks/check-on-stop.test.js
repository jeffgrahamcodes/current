// The Claude Code Stop hook: runs the checks when Claude finishes a turn and sends a failure back once.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function stop(command, { stopHookActive = false } = {}) {
  const input = JSON.stringify({ hook_event_name: "Stop", stop_hook_active: stopHookActive });
  return spawnSync("node", ["scripts/claude-hooks/check-on-stop.mjs", command], { input, encoding: "utf8" });
}

describe("check-on-stop", () => {
  it("lets Claude stop when the checks pass", () => {
    const result = stop("echo all checks pass");
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
  });

  it("blocks the stop and sends the checks' output back when they fail", () => {
    const result = stop("echo FAIL ESLint && exit 1");
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("echo FAIL ESLint && exit 1");
    expect(result.stderr).toContain("FAIL ESLint");
  });

  it("lets Claude stop the second time, so it can't loop", () => {
    const result = stop("echo FAIL ESLint && exit 1", { stopHookActive: true });
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
  });

  it("keeps a long failure short and keeps its end, where the summary is", () => {
    const result = stop(
      "node -e \"console.log('x'.repeat(100000)); console.log('summary: FAIL Prettier'); process.exit(1)\"",
    );
    expect(result.status).toBe(2);
    expect(result.stderr.length).toBeLessThan(30000);
    expect(result.stderr).toContain("summary: FAIL Prettier");
  });
});
