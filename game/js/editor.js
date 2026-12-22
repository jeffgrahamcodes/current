// The code editor: a textarea with line numbers beside it (spec 6.4 and 6.5, R-33).
// Tab indents and Shift+Tab removes indenting. Esc releases the editor, so the next
// Tab moves on. Ctrl+Enter runs the example or Try, never Check.
import { h } from "./dom.js";

const INDENT = "    ";

export function createEditor({ id, label, note, value = "", minRows = 6, onChange, onRun }) {
  const noteId = `${id}-note`;
  const gutter = h("div", { class: "gutter", "aria-hidden": "true" });
  const textarea = h("textarea", {
    id,
    class: "code",
    spellcheck: "false",
    autocapitalize: "off",
    autocomplete: "off",
    autocorrect: "off",
    wrap: "off",
    "aria-describedby": noteId,
  });
  textarea.value = value;

  let released = false;

  function refresh() {
    const count = textarea.value.split("\n").length;
    // One spare row, so a sideways scrollbar never covers the last line.
    textarea.rows = Math.max(minRows, count + 1);
    if (gutter.childElementCount !== count) {
      gutter.replaceChildren(...Array.from({ length: count }, (_, index) => h("span", { text: String(index + 1) })));
    }
  }

  // Replaces the selection, keeping the browser's undo history when it can.
  function insert(text) {
    textarea.focus();
    if (!document.execCommand("insertText", false, text)) {
      textarea.setRangeText(text, textarea.selectionStart, textarea.selectionEnd, "end");
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  function selectedLines() {
    const { selectionStart: start, selectionEnd: end, value: text } = textarea;
    const from = text.lastIndexOf("\n", start - 1) + 1;
    const last = end > start && text[end - 1] === "\n" ? end - 1 : end;
    const newline = text.indexOf("\n", last);
    return { from, to: newline === -1 ? text.length : newline, start, end };
  }

  function indent() {
    const { from, to, start, end } = selectedLines();
    const block = textarea.value.slice(from, to);
    if (start === end || !textarea.value.slice(start, end).includes("\n")) {
      insert(INDENT);
      return;
    }
    const next = block
      .split("\n")
      .map((line) => INDENT + line)
      .join("\n");
    textarea.setSelectionRange(from, to);
    insert(next);
    textarea.setSelectionRange(from, from + next.length);
  }

  function outdent() {
    const { from, to, start, end } = selectedLines();
    const lines = textarea.value.slice(from, to).split("\n");
    const removed = lines.map((line) => line.match(/^ {0,4}/)[0].length);
    if (removed.every((n) => n === 0)) return;
    const next = lines.map((line, index) => line.slice(removed[index])).join("\n");
    textarea.setSelectionRange(from, to);
    insert(next);
    if (start === end) {
      const cursor = Math.max(from, start - removed[0]);
      textarea.setSelectionRange(cursor, cursor);
    } else {
      textarea.setSelectionRange(from, from + next.length);
    }
  }

  textarea.addEventListener("focus", () => {
    released = false;
  });
  textarea.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      released = true;
      return;
    }
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onRun?.();
      return;
    }
    if (event.key === "Tab" && !released && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      if (event.shiftKey) outdent();
      else indent();
      return;
    }
    if (event.key !== "Tab" && event.key !== "Shift") released = false;
  });
  textarea.addEventListener("input", () => {
    refresh();
    onChange?.(textarea.value);
  });

  refresh();

  const element = h(
    "div",
    { class: "field" },
    h("label", { class: "file-name", for: id, text: label }),
    h("div", { class: "editor" }, gutter, textarea),
    h("p", { class: "note", id: noteId, text: note }),
  );

  return {
    element,
    textarea,
    get value() {
      return textarea.value;
    },
    setValue(text) {
      textarea.value = text;
      refresh();
    },
  };
}
