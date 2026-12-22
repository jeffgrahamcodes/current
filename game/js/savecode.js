// Save codes (spec 5.5): "CUR1." + base64url of the UTF-8 JSON state (without the theme)
// + "." + an 8-character FNV-1a checksum of the middle part. Pure functions.
// The checksum catches a cut-off paste. A save code isn't meant to be tamper-proof.
import { fnv1a } from "./hash.js";

export const SAVE_CODE_PREFIX = "CUR1.";
export const FORMAT = 1;

const POINTS = new Set([0, 5, 7, 10]);

function toBase64url(text) {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64url(text) {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export function encodeSaveCode(state) {
  const saved = { ...state };
  delete saved.theme;
  const middle = toBase64url(JSON.stringify(saved));
  return `${SAVE_CODE_PREFIX}${middle}.${fnv1a(middle)}`;
}

export function decodeSaveCode(text) {
  const fail = (reason) => ({ ok: false, reason });
  const clean = String(text ?? "").replace(/\s+/g, "");
  if (!clean.startsWith(SAVE_CODE_PREFIX)) return fail("prefix");
  const parts = clean.slice(SAVE_CODE_PREFIX.length).split(".");
  if (parts.length !== 2) return fail("parts");
  const [middle, checksum] = parts;
  if (!/^[A-Za-z0-9_-]+$/.test(middle) || fnv1a(middle) !== checksum) return fail("checksum");
  let json;
  try {
    json = fromBase64url(middle);
  } catch {
    return fail("base64");
  }
  let state;
  try {
    state = JSON.parse(json);
  } catch {
    return fail("json");
  }
  if (state?.format !== FORMAT) return fail("format");
  if (!isValidState(state)) return fail("shape");
  return { ok: true, state };
}

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isCount = (value) => Number.isInteger(value) && value >= 0;

function isValidRecord(record) {
  return (
    isObject(record) &&
    isCount(record.failedChecks) &&
    (record.lastFailedHash === null ||
      (typeof record.lastFailedHash === "string" && /^[0-9a-f]{8}$/.test(record.lastFailedHash))) &&
    isCount(record.hintsOpened) &&
    typeof record.solutionViewed === "boolean" &&
    typeof record.passed === "boolean" &&
    POINTS.has(record.points)
  );
}

function isValidChapter(chapter) {
  return (
    isObject(chapter) &&
    Array.isArray(chapter.lessonsDone) &&
    chapter.lessonsDone.every((id) => typeof id === "string") &&
    isObject(chapter.editors) &&
    Object.values(chapter.editors).every(
      (editor) => isObject(editor) && typeof editor.code === "string" && typeof editor.answers === "string",
    ) &&
    isObject(chapter.checkpoints) &&
    Object.values(chapter.checkpoints).every(isValidRecord) &&
    isObject(chapter.journal) &&
    Object.values(chapter.journal).every((entry) => typeof entry === "string")
  );
}

// The saved state's shape (spec 5.2). Used for save codes and for what storage loads.
export function isValidState(state) {
  return (
    isObject(state) &&
    state.format === FORMAT &&
    (state.theme === undefined || ["system", "light", "dark"].includes(state.theme)) &&
    isObject(state.chapters) &&
    Object.values(state.chapters).every(isValidChapter)
  );
}
