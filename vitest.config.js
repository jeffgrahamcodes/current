import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/js/**/*.test.js"],
    environment: "node",
    // A stray .only would skip every other test, so it fails the run instead.
    allowOnly: false,
  },
});
