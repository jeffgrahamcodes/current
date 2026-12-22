// INT-04 and INT-02: Keeper turns an error result into its line from text/keeper.json.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { keeperAfterCheck, keeperMessage } from "../../game/js/keeper.js";

const keeper = JSON.parse(readFileSync("game/text/keeper.json", "utf8"));

const ERRORS = {
  "eof-try": { rule: "eof-try", line: 2, detail: {}, text: "EOFError: EOF when reading a line" },
  "eof-check": { rule: "eof-check", line: 2, detail: { count: 2 }, text: "EOFError: EOF when reading a line" },
  indent: { rule: "indent", line: 1, detail: {}, text: "IndentationError: unexpected indent" },
  curly: { rule: "curly", line: 1, detail: {}, text: "SyntaxError: invalid character '“' (U+201C)" },
  quote: { rule: "quote", line: 3, detail: {}, text: "SyntaxError: unterminated string literal (detected at line 3)" },
  paren: { rule: "paren", line: 2, detail: {}, text: "SyntaxError: '(' was never closed" },
  syntax: { rule: "syntax", line: 2, detail: {}, text: "SyntaxError: invalid syntax. Perhaps you forgot a comma?" },
  capital: {
    rule: "capital",
    line: 1,
    detail: { name: "Print", fix: "print" },
    text: "NameError: name 'Print' is not defined. Did you mean: 'print'?",
  },
  name: {
    rule: "name",
    line: 2,
    detail: { name: "nme" },
    text: "NameError: name 'nme' is not defined. Did you mean: 'name'?",
  },
  "text-math": {
    rule: "text-math",
    line: 3,
    detail: {},
    text: "TypeError: can't multiply sequence by non-int of type 'str'",
  },
  mix: { rule: "mix", line: 1, detail: {}, text: 'TypeError: can only concatenate str (not "int") to str' },
  "int-blank": {
    rule: "int-blank",
    line: 1,
    detail: {},
    text: "ValueError: invalid literal for int() with base 10: ''",
  },
  "int-text": {
    rule: "int-text",
    line: 1,
    detail: { value: "'ten'" },
    text: "ValueError: invalid literal for int() with base 10: 'ten'",
  },
  zero: { rule: "zero", line: 2, detail: {}, text: "ZeroDivisionError: division by zero" },
  "too-much": { rule: "too-much", line: 2, detail: {}, text: null },
  timeout: { rule: "timeout", line: null, detail: {}, text: null },
  "no-input": { rule: "no-input", line: null, detail: {}, text: null },
  "debug-first": {
    rule: "debug-first",
    line: 2,
    detail: {},
    text: "AttributeError: 'str' object has no attribute 'shout'",
  },
};

describe("keeperMessage", () => {
  for (const [rule, error] of Object.entries(ERRORS)) {
    it(`gives the ${rule} line with every placeholder filled (R-16)`, () => {
      const message = keeperMessage(error, keeper);
      expect(message.rule).toBe(rule);
      expect(message.text.length).toBeGreaterThan(20);
      expect(message.text).not.toMatch(/[{}]/);
    });
  }

  it("fills {line} and {name}", () => {
    const message = keeperMessage(ERRORS.name, keeper);
    expect(message.text).toContain("line 2");
    expect(message.text).toContain("nme");
  });

  it("fills {value}", () => {
    expect(keeperMessage(ERRORS["int-text"], keeper).text).toContain("'ten'");
  });

  it("fills {count}, and says 1 answer for one", () => {
    expect(keeperMessage(ERRORS["eof-check"], keeper).text).toContain("reads 2 answers");
    const one = { ...ERRORS["eof-check"], detail: { count: 1 } };
    expect(keeperMessage(one, keeper).text).toContain("reads 1 answer.");
  });

  it("keeps Python's own error line for the small code text below (R-16)", () => {
    expect(keeperMessage(ERRORS.name, keeper).raw).toBe("NameError: name 'nme' is not defined. Did you mean: 'name'?");
  });

  it("shows the Debug First checklist and the raw error for anything else (R-17)", () => {
    const message = keeperMessage(ERRORS["debug-first"], keeper);
    expect(message.steps).toEqual([
      "Read the last line of the error.",
      "Go to the line number it names.",
      "Check what changed since the code last worked.",
    ]);
    expect(message.raw).toBe("AttributeError: 'str' object has no attribute 'shout'");
  });

  it("gives no checklist for a known rule", () => {
    expect(keeperMessage(ERRORS.zero, keeper).steps).toEqual([]);
  });

  it("falls back to Debug First for a rule it doesn't know", () => {
    const message = keeperMessage({ rule: "something-new", line: 1, detail: {}, text: "OSError: x" }, keeper);
    expect(message.rule).toBe("debug-first");
    expect(message.raw).toBe("OSError: x");
  });

  it("gives the about 5 seconds line for a timeout (R-05)", () => {
    const message = keeperMessage(ERRORS.timeout, keeper);
    expect(message.text).toContain("about 5 seconds");
    expect(message.raw).toBeNull();
  });

  it("names the built-in and its lowercase form in the capital line (CP-5)", () => {
    const message = keeperMessage(ERRORS.capital, keeper);
    expect(message.text).toContain("Python doesn't know Print on line 1.");
    expect(message.text).toContain("Print and print are different names. Use print, all in lowercase.");
    expect(message.line).toBe(1);
  });

  it("asks for straight quotes in the curly line (CP-5)", () => {
    const message = keeperMessage(ERRORS.curly, keeper);
    expect(message.text).toContain("Line 1 has a curly quote");
    expect(message.text).toContain("straight quotes");
  });

  it("points to input() in the no-input line, with no line number or raw error (CP-4)", () => {
    const message = keeperMessage(ERRORS["no-input"], keeper);
    expect(message.text).toContain("never calls `input()`");
    expect(message.line).toBeNull();
    expect(message.raw).toBeNull();
    expect(message.steps).toEqual([]);
  });
});

describe("keeperAfterCheck: what Keeper shows after a Check (R-44)", () => {
  const set = (extra = {}) => ({
    answers: ["Sam Lee"],
    expected: ["Crew member: Sam Lee", "Status: ready"],
    got: ["Crew member: Jordan", "Status: ready"],
    transcript: [{ out: "Crew member: Jordan" }, { out: "Status: ready" }],
    error: null,
    passed: false,
    missing: "Crew member: Sam Lee",
    near: null,
    no_input: false,
    ...extra,
  });
  const passedSet = () => set({ answers: ["Jordan"], passed: true, missing: null });

  it("gives the no-input line for a set with no_input", () => {
    const shown = keeperAfterCheck({ passed: false, sets: [passedSet(), set({ no_input: true })] });
    expect(shown.rule).toBe("no-input");
    expect(keeperMessage(shown, keeper).text).toContain("can't read the answers");
  });

  it("gives the set's error when there is one", () => {
    const error = { ...ERRORS.name, line: 1 };
    const shown = keeperAfterCheck({ passed: false, sets: [set({ error, got: [], missing: null })] });
    expect(shown).toEqual(error);
  });

  it("gives the Check's own error, such as a timeout", () => {
    const shown = keeperAfterCheck({ passed: false, timedOut: true, error: ERRORS.timeout, sets: [] });
    expect(shown).toEqual(ERRORS.timeout);
  });

  it("gives nothing for a set that read its answers and didn't match", () => {
    expect(keeperAfterCheck({ passed: false, sets: [passedSet(), set()] })).toBeNull();
  });

  it("gives nothing for a passing Check", () => {
    expect(keeperAfterCheck({ passed: true, sets: [passedSet(), passedSet(), passedSet()] })).toBeNull();
  });
});
