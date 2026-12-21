import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("groundwork", () => {
  it("pins Pyodide to exactly 0.26.4", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    expect(pkg.dependencies.pyodide).toBe("0.26.4");
  });
});
