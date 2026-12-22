// npm test: runs pytest, Vitest, and Playwright in turn. Every runner runs even if
// an earlier one fails, so one run shows every failure. Exits 1 if any runner failed.
import { runSteps } from "./steps.mjs";

const runners = ["test:py", "test:js", "test:e2e"].map((name) => ({
  name: `npm run ${name}`,
  command: `npm run ${name}`,
}));
process.exit(runSteps("npm test summary", runners) ? 0 : 1);
