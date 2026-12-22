// npm run check: formatting, lint rules, types, secrets, then the tests with coverage.
// Every step runs even if an earlier one fails. Exits 1 if any step failed.
// --quick (npm run check:quick) runs pytest and Vitest instead of all of npm test, leaving out Playwright.
import { runSteps } from "./steps.mjs";

const quick = process.argv.includes("--quick");

const tests = quick
  ? [
      { name: "pytest", command: "npm run test:py" },
      { name: "Vitest", command: "npm run test:js" },
    ]
  : [{ name: "npm test", command: "npm test" }];

const steps = [
  { name: "Prettier", command: "prettier --check ." },
  { name: "ESLint", command: "eslint ." },
  { name: "tsc game/js", command: "tsc -p tsconfig.json" },
  { name: "tsc worker", command: "tsc -p game/worker/tsconfig.json" },
  { name: "ruff format", command: "uv run ruff format --check" },
  { name: "ruff check", command: "uv run ruff check" },
  { name: "ty", command: "uv run ty check" },
  // A .env in a commit is a leak, so the history scan uses gitleaks' defaults and allows nothing.
  { name: "gitleaks history", command: "gitleaks git --no-banner --redact" },
  { name: "gitleaks working tree", command: "gitleaks dir . --no-banner --redact --config .gitleaks-worktree.toml" },
  ...tests,
];

process.exit(runSteps(quick ? "npm run check:quick summary" : "npm run check summary", steps) ? 0 : 1);
