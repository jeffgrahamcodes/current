// Runs each step's command in turn, even after one fails, so one run shows every failure.
// Prints a pass or FAIL line for each step and returns whether they all passed.
import { spawnSync } from "node:child_process";

export function runSteps(title, steps) {
  const results = [];
  for (const { name, command } of steps) {
    console.log(`\n> ${name}: ${command}`);
    const { status, signal, error } = spawnSync(command, { stdio: "inherit", shell: true });
    if (signal) {
      console.error(`\n${name} was stopped by ${signal}.`);
      process.exit(1);
    }
    if (error) console.error(error.message);
    results.push({ name, ok: status === 0 && !error });
  }

  console.log(`\n${title}`);
  for (const { name, ok } of results) console.log(`  ${ok ? "pass" : "FAIL"}  ${name}`);
  return results.every((result) => result.ok);
}
