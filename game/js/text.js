// Fills {placeholders} in a line from ui.json or a chapter file.

export function fill(template, values = {}) {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
}
