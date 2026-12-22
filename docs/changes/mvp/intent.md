# Intent: Current

## Problem

Ninth graders at Digital Pioneers Academy start with very different experience. Some have never written a line of code, and a few have already decided coding isn't for them. Lessons alone don't give scholars a reason to keep going when Python gets hard, like when an error message shows up in red or a loop won't stop. Scholars need a place to practice between lessons that feels like their own story, tells them clearly what went wrong, and never makes a wrong answer feel like a verdict on them.

## Proposed outcome

Current is a browser-based story game that teaches Python through the Python course. Scholars restore the neighborhood tech center after a storm knocks out the power on their block. Each chapter is a district of the story, and each one teaches a unit from the DPA High School CS Scope and Sequence in order.

### Version 1

Version 1 is Chapter 1 plus the engine that runs chapters. Chapter content lives in data files, so later chapters can be added without changing the game logic. Version 1 is done when Chapter 1 meets every success criterion below on a school Chromebook. Chapters 2 and beyond follow after Chapter 1 is tested with scholars.

Chapter 1 fits in one class period: about 3 short lessons and 3 checkpoints, 40 to 50 minutes.

### Chapters

- **1. Open the Doors:** variables, input, print, and converting between text and numbers (Unit 3).
- **2. The Bus Route:** conditionals (Unit 5).
- **3. Night Walk:** while and for loops (Unit 7).
- **4. The Toolbox:** functions (Unit 9).
- **5. The Corner Store Ledger:** lists and dictionaries (Units 12 and 13).
- **6. The Radio Code:** string methods and slicing (Unit 10). This one sits out of unit order on purpose.
- **7. The Network Logs:** reading and writing files (Unit 15).
- **Finale, Your Block:** the capstone, where scholars build a map of their own block.

### Learning before checking

Each chapter opens with short lessons. A lesson explains one idea in plain language and gives an example the scholar can run, change, and run again. The output or error appears right under the example. When an example calls `input()`, the scholar types answers in an Answers box under the editor, one per line. The box starts with sample answers, and the scholar can change them. Scholars learn the tools first, then use them at the checkpoint.

The first time through a chapter, scholars step through each lesson before the checkpoint unlocks. When they replay a chapter, they can skip the lessons.

### Checkpoints

A checkpoint has two buttons:

- **Try** runs the scholar's code with the answers in the Answers box, the same box the lessons use. It's free practice and never counts as an attempt.
- **Check** runs the code with scripted inputs, using at least two sets of answers so that hard-coded output can't pass. It passes when the expected lines appear in the lines from `print()`, in the same order. Extra printed lines are allowed. Extra spaces at the end of a line and blank lines are ignored. Capitals and punctuation still count. Each Check that doesn't pass is a failed Check, unless the code hasn't changed since the last failed Check. That Check shows the same result and doesn't add to the count. Spaces at the end of a line and blank lines don't count as changes.

The output panel shows each `input()` prompt next to its answer, like a terminal. Prompt text is never checked, so any wording passes.

### Keeper and errors

Keeper, the crew's voice in the game, translates common Python errors into a plain next step. The common Chapter 1 errors are:

- SyntaxError and IndentationError, such as a missing quote or parenthesis, or a stray space at the start of a line.
- NameError, such as a typo in a variable name, or text missing its quotes.
- TypeError from mixing text and numbers, such as `"Age: " + 5`.
- ValueError from `int()` on text, such as `int("ten")`.
- EOFError, when the code calls `input()` more times than there are answers, in the Answers box or in a Check.
- ZeroDivisionError, such as dividing by an answer of 0.
- Code that runs too long. The game stops it after 4.5 seconds, so it always stops within 5 seconds.

For any other error, Keeper shows the raw error with the **Debug First** prompt, a short checklist:

1. Read the last line of the error.
2. Go to the line number it names.
3. Check what changed since the code last worked.

### Hints and points

Hints unlock after a failed Check, and each one appears only when the scholar asks for it. The worked solution unlocks after three failed Checks and is marked "reviewed," not "earned." The scholar still finishes the checkpoint with a passing Check.

Pioneer Points are awarded once per checkpoint:

| Result | Pioneer Points |
| --- | --- |
| Pass on the first Check | 10 |
| Pass on a later Check | 5 |
| Bonus: pass after a failed Check, with no hints opened | +2 |
| Worked solution viewed before passing | 0 |

### Crew journal

Each chapter ends with two reflection prompts about what the scholar tried first and what they already know. Journal entries are part of the progress summary below. The game sends nothing anywhere.

### Saving and sharing progress

Scholars share Chromebooks and may not get the same one next class, so progress can't depend on one device. The game saves to the browser as the scholar plays. A **Copy my progress** button gives the scholar a text summary: checkpoints passed, points, journal entries, and a save code. The scholar pastes the summary wherever the teacher collects work, such as Google Classroom. Pasting the save code into the game on any Chromebook picks up where they left off. A **Start fresh** button clears the device for the next scholar.

## Affected users and systems

- Scholars, who play on shared school Chromebooks during class. A scholar may use a different Chromebook from one class to the next.
- Jeff, who reviews chapters before classroom use, reads the progress summaries scholars paste in, and decides what goes to scholars.
- The browser, which runs the page and the Python runtime.
- Pyodide, the Python runtime, served from the game's own site.
- Vercel, which hosts the game as static files. Render is the backup if the school filter blocks Vercel. The school has approved both.
- The place scholars paste progress summaries, such as Google Classroom.
- The DPA High School CS Scope and Sequence SY26-27, which sets the unit order for each chapter.

## Constraints

- Runs in a browser on a school Chromebook with no install, no plugins, and no admin rights.
- Python runs through Pyodide, served from the game's own site and not from a CDN. Version 1 has no server code.
- Hosting is on Vercel, with Render as the backup if the school filter blocks Vercel. The school has approved both.
- Progress can't depend on staying on one device, since scholars share Chromebooks.
- Chapter 1 uses only Unit 3 concepts: variables, input, print, str, int, and arithmetic.
- Checkpoints use scripted inputs. Scholars never type into a live prompt during a checkpoint.
- The game collects no personal data. Journal text and save codes leave the page only when a scholar copies them.
- Story text stays free of violence, crime, police, and real people or businesses.
- Scholar-facing text is written at about a 6th grade reading level, with short sentences.
- No scholar-facing text uses shaming language or the words "wrong" or "failed."
- Chapter 1 is ready for a scholar playtest in January 2027.
- Not in version 1: accounts, leaderboards or comparisons between scholars, an AI chatbot, graphics beyond text and simple layout, automatic grades that replace the teacher's judgment, a direct link to the school's gradebook, offline play or designing for play at home, tested screen reader support, and text in languages other than English.

## Success criteria

Other docs cite these as INT-01 through INT-09, by number.

1. A scholar opens the link on a school Chromebook on the school network, with nothing cached, and the first lesson example is ready to run within 20 seconds, with no install and no sign-in.
2. Student code that loops forever stops within 5 seconds, the page stays responsive, and Keeper explains that the code ran too long and suggests checking for a loop that never ends.
3. A checkpoint passes any correct program that prints the expected lines in order, ignoring spaces at the end of a line, blank lines, extra printed lines, and the text of `input()` prompts, and fails a program that hard-codes its output without reading input.
4. Every common Chapter 1 error listed under "Keeper and errors" shows its matching Keeper line, unknown errors show the Debug First prompt with the raw error, and no Keeper line uses shaming language or the words "wrong" or "failed."
5. Hints appear only after a failed Check and only when clicked, the worked solution unlocks only after three failed Checks, and Try never counts as an attempt. Points match the points table and are awarded once per checkpoint, no matter how many times the scholar runs it.
6. A scholar's code, points, lesson progress, and journal entries survive a page refresh. A save code copied on one Chromebook restores them on another, and Start fresh clears them from the device. The game still runs, with a note, if browser storage is blocked.
7. A full playthrough of Chapter 1 sends no personal data anywhere, and every network request goes to the game's own site.
8. Before a chapter reaches scholars, 3 to 5 scholars have played it in class, their feedback is recorded with the date and grade levels but no names, and the changes are made. Before version 1 is called done, someone has played Chapter 1 end to end in a real browser on a school Chromebook, with no errors in the console.
9. Every action in Chapter 1 works with a keyboard alone, including moving out of the code editor. Text and controls meet WCAG AA contrast in light and dark mode, and the page stays usable at 200% zoom.

## Decisions

- **Playtest consent:** playtests are a normal class activity under the school's existing consent. The game collects no data, and feedback notes record no names.
- **Teacher view:** Jeff sees progress and journal entries through the summary scholars copy and paste. There is no teacher dashboard in version 1.
- **Hosting:** Jeff deploys a one-line test page to Vercel and to Render and opens both on a school Chromebook on the school network. If both load, the game goes on Vercel. If Vercel is blocked, it goes on Render.
- **Output matching:** Check passes when the expected lines appear in order. Extra printed lines are allowed, so a scholar who asks a question with `print()` before calling `input()` still passes.
- **Repeat Checks:** a Check on unchanged code doesn't count as another failed Check, so opening the worked solution takes three real attempts.
- **After the worked solution:** the scholar still passes a Check. The checkpoint is then marked Reviewed, and the next one opens.
- **Step order:** Chapter 1 runs its lessons first, then its checkpoints. Revisit after the playtest.
- **Time limit:** the game stops code at 4.5 seconds, which leaves room for timer delay inside the 5 seconds in INT-02.
- **Save codes:** Pioneer Points are for motivation only and don't count toward grades or rewards. A save code carries a checksum to catch a cut-off paste, and it doesn't need to be tamper-proof.
- **Words:** "wrong" and "failed" stay out of all scholar-facing text, not only Keeper's lines.

## Open questions

- **Chromebook sign-in:** do scholars sign in to Chromebooks with their own school accounts, and do the Chromebooks erase data at sign-out? Ask IT. The design works either way, but the answer decides whether the save code is the only way to continue from one class to the next.
