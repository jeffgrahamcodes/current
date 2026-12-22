# Intent: playtest

Branch `playtest`. Drafted 2026-12-22 from Jeff's notes.

## Problem

Chapter 1 works, but it plays like a worksheet with a story paragraph on top.

- The story goes quiet after Lesson 1. A checkpoint gives a task but no reason, and a passing Check says nothing about the tech center.
- Scholars sit through three lessons before they write a program of their own.
- Every checkpoint starts from a blank editor, the first one included.
- When code runs but doesn't do the job, Keeper says nothing. A common case is a program that never reads the answers, such as `name = "Jordan"`. It matches the first answer set, stops on the second, and only the "Not yet" view hints at why.
- Two common slips get lines that don't fit them. `Print("hi")` gets the `name` line, which says to check the spelling "against the line where you made it." Curly quotes pasted from a document get the general `syntax` line, or the `quote` line when only one of the pair is curly.
- A Check on an empty editor counts as a Check that doesn't pass. It opens the hints and lowers the points before the scholar has written anything.

Scholars play Chapter 1 in January 2027. This change fixes these things first, so the playtest tells us about the game and not about gaps we already know.

## Proposed outcome

Chapter 1 has four short lessons and three checkpoints, in this order:

1. Lesson 1, print (today's Lesson 1)
2. Lesson 2, input (today's Lesson 2)
3. Checkpoint 1, Sign the crew in
4. Lesson 3, joining text (new), which teaches `+`
5. Checkpoint 2, Post the jobs
6. Lesson 4, numbers (today's Lesson 3, "Text and numbers")
7. Checkpoint 3, Count the power
8. Crew journal

The story runs through the chapter. Each checkpoint opens with a line or two on why the crew needs it, and each passing Check says what changed in the center. The help fades: Checkpoint 1 starts with some code or comments, Checkpoint 2 with less, and Checkpoint 3 with a blank editor. Keeper gets three new lines: for code that never reads the answers, for a built-in name with a stray capital, and for curly quotes. A Check on an empty editor or an unchanged starter is free, and asks the scholar to write some code first.

Progress saved before this change keeps its code, points, journal entries, passed checkpoints, and finished lessons. The new joining text lesson starts not done, so a checkpoint after it that isn't passed yet waits for it, as it would for any scholar.

What changes in `docs/spec.md` when the change is done:

- Section 10 says to revisit "lessons first" after the playtest. This change makes that call before it: lessons and checkpoints take turns. Section 1.2 changes to match.
- R-41 and the points rules in section 5.3 gain the free empty Check (CP-6).
- Section 4.4 gains the new Keeper lines.
- Section 7 gains the new lesson, the starters, and the story text.
- Following from CP-2, the step row in section 6.1 has eight stops, not seven, and the summary in section 5.6 counts four lessons.

## Constraints

- INT-01 to INT-09 still hold. The points table in section 5.3 stays the same.
- Chapter 1 still uses only Unit 3 concepts (R-39), and still fits one class period of 40 to 50 minutes, with four short lessons.
- New words follow the same rules as the rest (section 1.5 and R-38): about a 6th grade reading level, short sentences, no "wrong" or "failed," and no exclamation marks. That includes comments in starter code. Jeff reads them all before scholars do.

## Not in this change

- A picture of the center that lights up. Section 1.6 rules out graphics beyond text and simple layout, so that waits for the playtest.
- Chapter 2.
- The logo, which has its own pull request.
- A button that puts a checkpoint's starter back. The playtest will show if scholars need one.

## Success criteria

**CP-1. The story reacts.** Every checkpoint opens with a line or two that says why the crew needs it. A passing Check shows a line or two on what changed in the center, such as the doors unlocking or the lights coming on. It shows for Earned and for Reviewed.

**CP-2. Scholars code sooner.** The steps run: print, input, Checkpoint 1, joining text, Checkpoint 2, numbers, Checkpoint 3, crew journal. Joining text is a new lesson that teaches `+` before Checkpoint 2 needs it. Each checkpoint uses only what the lessons before it taught.

**CP-3. The help fades.** Checkpoint 1 starts with some code or comments in the editor. Checkpoint 2 starts with less. Checkpoint 3 starts blank. No starter passes a Check as it is.

**CP-4. Keeper helps when code runs but isn't right.** If a Check doesn't pass because the program never reads the answers, such as `name = "Jordan"`, Keeper says so in plain words and points to `input()`. This line is for programs with no `input()` call at all. A program that calls `input()` but doesn't use the answer gets the usual "Not yet" view. Correct programs never trigger that line.

**CP-5. Keeper names two common slips.** A built-in name with a stray capital, such as `Print`, gets a line about capitals. Curly quotes pasted from a document get a line about straight quotes.

**CP-6. An empty Check is free.** A Check on an empty editor, or on starter code nobody has changed, doesn't count as an attempt, doesn't open hints, and doesn't lower the points. The game asks the scholar to write some code first. Code with only comments, spaces, and blank lines counts as empty. Spaces at the end of a line and blank lines don't count as changes to the starter, as in R-41.

**CP-7. Old progress still loads.** Saved progress and save codes from the current version keep their code, points, and journal entries.
