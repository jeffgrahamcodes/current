# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Look in the reviewer's and ui-check's reports, this change's entries in `docs/STATUS.md`, and `git log main..HEAD`. Earlier sessions are often cleared, so ask the person what they corrected if it isn't written down.
2. Check each mistake against "Seen once" below and the older entries in `docs/STATUS.md`. For a mistake that has now happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. Then take it off "Seen once". Add each new mistake to "Seen once", with the change it came from.
3. Remove anything out of date in `AGENTS.md`, `docs/TECH_STACK.md`, `docs/REVIEW.md`, `.claude/agents/`, the `brand` skill and "Seen once", and suggest changes to `docs/STANDARDS.md` for the person to make.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

Mistakes that have happened once, each with the change it came from. If one happens again, step 2 turns it into a rule or a check.

- `mvp`: `doCheck` in `app.js` read the checkpoint record before a long Check and wrote over it after, so a hint or the worked solution opened during the Check was undone.
- `playtest`: Keeper's `curly` rule picks a real missing closing quote when the line also has a curly apostrophe, such as `print("It’s ready)` (`_has_curly_quote` in `game/checker/checker.py`, a review nit left as it is).
- `playtest`: the `npm run serve` started for ui-check still held port 4173, so the next `npm run check` failed until it was stopped.
