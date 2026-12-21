// Small helpers for building the page. Text always goes in as text, never as HTML.

export function h(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (value === false || value == null) continue;
    if (key === "class") element.className = value;
    else if (key === "text") element.textContent = value;
    else element.setAttribute(key, value === true ? "" : value);
  }
  element.append(...children.flat(Infinity).filter((child) => child != null && child !== false));
  return element;
}

// Text with `code` spans becomes text nodes and <code> elements.
export function inline(text) {
  return text
    .split(/`([^`]+)`/)
    .map((part, index) => (index % 2 ? h("code", { text: part }) : document.createTextNode(part)))
    .filter((node) => node.textContent !== "");
}
