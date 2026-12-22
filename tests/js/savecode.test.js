// INT-06: save codes (spec 5.5).
import { describe, expect, it } from "vitest";
import { fnv1a } from "../../game/js/hash.js";
import { decodeSaveCode, encodeSaveCode } from "../../game/js/savecode.js";
import { FINISHED_STATE } from "./fixtures.js";

const WITHOUT_THEME = { ...FINISHED_STATE };
delete WITHOUT_THEME.theme;

function withMiddle(middle) {
  return `CUR1.${middle}.${fnv1a(middle)}`;
}

function base64url(text) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

describe("round trip (R-26)", () => {
  it("gives back the same state, without the theme", () => {
    const code = encodeSaveCode(FINISHED_STATE);
    expect(code.startsWith("CUR1.")).toBe(true);
    expect(code).toMatch(/^CUR1\.[A-Za-z0-9_-]+\.[0-9a-f]{8}$/);
    const decoded = decodeSaveCode(code);
    expect(decoded.ok).toBe(true);
    expect(decoded.state).toEqual(WITHOUT_THEME);
    expect(decoded.state.theme).toBeUndefined();
  });

  it("ignores spaces and line breaks in a pasted code", () => {
    const code = encodeSaveCode(FINISHED_STATE);
    const wrapped = "  " + code.match(/.{1,60}/g).join("\n") + " \r\n\t";
    expect(decodeSaveCode(wrapped).state).toEqual(WITHOUT_THEME);
    const spaced = code.slice(0, 40) + " " + code.slice(40, 90) + "  " + code.slice(90);
    expect(decodeSaveCode(spaced).state).toEqual(WITHOUT_THEME);
  });

  it("keeps journal text with accented letters and symbols", () => {
    const state = structuredClone(WITHOUT_THEME);
    state.chapters.ch1.journal = {
      j1: "Mi código: ñ, é, ü, ß, 你好, emoji-free > < & \"quotes\" 'apostrophes' \\ back",
      j2: "€100 · ½ · →",
    };
    expect(decodeSaveCode(encodeSaveCode(state)).state).toEqual(state);
  });

  it("an empty start state round trips", () => {
    const state = { format: 1, chapters: {} };
    expect(decodeSaveCode(encodeSaveCode(state)).state).toEqual(state);
  });
});

describe("a code that doesn't decode changes nothing (R-26)", () => {
  const good = encodeSaveCode(FINISHED_STATE);

  const cases = {
    "a cut-off code": good.slice(0, good.length - 30),
    "a cut-off checksum": good.slice(0, -2),
    "one changed character": good.slice(0, 20) + (good[20] === "A" ? "B" : "A") + good.slice(21),
    "a wrong prefix": "CUR2." + good.slice(5),
    "no prefix": good.slice(5),
    "an empty paste": "",
    "random text": "hello there",
    "bad JSON": withMiddle(base64url("{not json")),
    "a wrong format number": withMiddle(base64url(JSON.stringify({ ...WITHOUT_THEME, format: 2 }))),
    "no format number": withMiddle(base64url(JSON.stringify({ chapters: {} }))),
    "the wrong shape: chapters is a list": withMiddle(base64url(JSON.stringify({ format: 1, chapters: [] }))),
    "the wrong shape: a record with text points": withMiddle(
      base64url(
        JSON.stringify({
          format: 1,
          chapters: {
            ch1: {
              ...WITHOUT_THEME.chapters.ch1,
              checkpoints: { c1: { ...WITHOUT_THEME.chapters.ch1.checkpoints.c1, points: "10" } },
            },
          },
        }),
      ),
    ),
    "the wrong shape: points not on the table": withMiddle(
      base64url(
        JSON.stringify({
          format: 1,
          chapters: {
            ch1: {
              ...WITHOUT_THEME.chapters.ch1,
              checkpoints: { c1: { ...WITHOUT_THEME.chapters.ch1.checkpoints.c1, points: 1000 } },
            },
          },
        }),
      ),
    ),
    "the wrong shape: an editor without code": withMiddle(
      base64url(
        JSON.stringify({
          format: 1,
          chapters: { ch1: { ...WITHOUT_THEME.chapters.ch1, editors: { c1: { answers: "" } } } },
        }),
      ),
    ),
    "not base64url": "CUR1.@@@@." + fnv1a("@@@@"),
    "an extra part": good + ".00000000",
  };

  for (const [name, code] of Object.entries(cases)) {
    it(name, () => {
      const result = decodeSaveCode(code);
      expect(result.ok).toBe(false);
      expect(result.state).toBeUndefined();
    });
  }
});

describe("size (spec 5.5)", () => {
  it("a finished Chapter 1 with typical code and journal entries makes a code under 6 KB", () => {
    const code = encodeSaveCode(FINISHED_STATE);
    console.log(`Save code for a finished Chapter 1: ${(code.length / 1024).toFixed(1)} KB`);
    expect(code.length).toBeLessThanOrEqual(6 * 1024);
  });
});
