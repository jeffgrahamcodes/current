// INT-04 and INT-02: Keeper turns an error result into its line from text/keeper.json.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { keeperMessage } from "../../game/js/keeper.js";

const keeper = JSON.parse(readFileSync("game/text/keeper.json", "utf8"));

const ERRORS = {
  "eof-try": { rule: "eof-try", line: 2, detail: {}, text: "EOFError: EOF when reading a line" },
  "eof-check": { rule: "eof-check", line: 2, detail: { count: 2 }, text: "EOFError: EOF when reading a line" },
  indent: { rule: "indent", line: 1, detail: {}, text: "IndentationError: unexpected indent" },
  quote: { rule: "quote", line: 3, detail: {}, text: "SyntaxError: unterminated string literal (detected at line 3)" },
  paren: { rule: "paren", line: 2, detail: {}, text: "SyntaxError: '(' was never closed" },
  syntax: { rule: "syntax", line: 2, detail: {}, text: "SyntaxError: invalid syntax. Perhaps you forgot a comma?" },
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
});
