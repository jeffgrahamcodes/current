// npm test: runs pytest, Vitest, and Playwright in turn. Every runner runs even if
// an earlier one fails, so one run shows every failure. Exits 1 if any runner failed.
import { spawnSync } from "node:child_process";

const runners = ["test:py", "test:js", "test:e2e"];
const results = [];

for (const name of runners) {
  const { status, signal, error } = spawnSync(`npm run ${name}`, { stdio: "inherit", shell: true });
  if (signal) {
    console.error(`\nnpm run ${name} was stopped by ${signal}.`);
    process.exit(1);
  }
  if (error) console.error(error.message);
  results.push({ name, ok: status === 0 && !error });
}

console.log("\nnpm test summary");
for (const { name, ok } of results) console.log(`  ${ok ? "pass" : "FAIL"}  npm run ${name}`);
process.exit(results.every((result) => result.ok) ? 0 : 1);
