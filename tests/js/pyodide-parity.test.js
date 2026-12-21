// INT-04, risk 3: every error program gets the same rule inside Pyodide 0.26.4
// as it does under pytest on local Python 3.12. The expected values in the fixture
// file are the ones tests/checker/test_errors.py checks.
import { readFileSync } from "node:fs";
import path from "node:path";
import { loadPyodide } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";

const programs = JSON.parse(readFileSync("tests/fixtures/error-programs.json", "utf8"));
let pyodide;
let checker;

beforeAll(async () => {
  pyodide = await loadPyodide({ indexURL: path.resolve("node_modules/pyodide") + path.sep });
  pyodide.FS.writeFile("/home/pyodide/checker.py", readFileSync("game/checker/checker.py", "utf8"));
  pyodide.runPython("import sys\nsys.path.insert(0, '/home/pyodide')");
  checker = pyodide.pyimport("checker");
}, 120_000);

describe("Pyodide parity", () => {
  it("runs Python 3.12, like pytest", () => {
    expect(pyodide.runPython("import sys; '.'.join(map(str, sys.version_info[:2]))")).toBe("3.12");
  });

  for (const program of programs) {
    it(`${program.id} gets ${program.rule} in Pyodide`, () => {
      const code = program.code.join("\n");
      let error;
      if (program.mode === "check") {
        const result = JSON.parse(checker.check_student(code, JSON.stringify(program.sets)));
        error = result.sets.at(-1).error;
      } else {
        error = JSON.parse(checker.run_student(code, JSON.stringify(program.answers))).error;
      }
      expect(error.rule).toBe(program.rule);
      expect(error.line).toBe(program.line);
      for (const [key, value] of Object.entries(program.detail ?? {})) expect(error.detail[key]).toBe(value);
      if (program.text) expect(error.text).toBe(program.text);
      if (program.text_contains) expect(error.text).toContain(program.text_contains);
    });
  }
});
