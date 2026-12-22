// ESLint: the recommended JavaScript and typescript-eslint rules, and no function over a
// cyclomatic complexity of 15. eslint-config-prettier comes last and leaves formatting to Prettier.
import js from "@eslint/js";
import prettier from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([
    "game/pyodide/",
    "dist/",
    "coverage/",
    "test-results/",
    "playwright-report/",
    ".venv/",
    "docs/",
    ".claude/",
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  { rules: { complexity: ["error", 15] } },
  { files: ["game/js/**"], languageOptions: { globals: globals.browser } },
  { files: ["game/worker/**"], languageOptions: { globals: globals.worker } },
  { files: ["scripts/**", "tests/**", "*.js"], languageOptions: { globals: globals.node } },
  // Playwright tests run in Node, and the callbacks they pass to page.evaluate run in the page.
  { files: ["e2e/**"], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  prettier,
]);
