// Turns an error result into Keeper's words, from text/keeper.json (R-16, R-17).
// A line can be one string, or {one, other} when it depends on {count}.

export function keeperMessage(error, keeper) {
  const rule = keeper.lines[error.rule] === undefined ? "debug-first" : error.rule;
  const detail = error.detail ?? {};
  let template = keeper.lines[rule];
  if (typeof template === "object") template = detail.count === 1 ? template.one : template.other;
  const values = { line: error.line, ...detail };
  const text = template.replace(/\{(\w+)\}/g, (match, key) => (values[key] == null ? match : String(values[key])));
  return {
    rule,
    text,
    steps: rule === "debug-first" ? keeper.debug_first_steps : [],
    raw: error.text ?? null,
    line: error.line ?? null,
  };
}
