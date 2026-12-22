import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/js/**/*.test.js", "tests/hooks/**/*.test.js"],
    environment: "node",
    // A stray .only would skip every other test, so it fails the run instead.
    allowOnly: false,
    coverage: {
      provider: "v8",
      include: ["game/js/**/*.js", "game/worker/**/*.js"],
      // These run only in the page, so the Playwright tests cover them (spec section 3).
      exclude: [
        "game/js/app.js",
        "game/js/dom.js",
        "game/js/editor.js",
        "game/js/runner.js",
        "game/worker/python-worker.js",
      ],
      reporter: ["text"],
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 },
    },
  },
});
