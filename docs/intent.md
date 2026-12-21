# Intent: Current

## Problem

Ninth graders at Digital Pioneers Academy start with very different experience. Some have never written a line of code, and a few have already decided coding isn't for them. Lessons alone don't give scholars a reason to keep going when Python gets hard, like when an error message shows up in red or a loop won't stop. Scholars need a place to practice between lessons that feels like their own story, tells them clearly what went wrong, and never makes a wrong answer feel like a verdict on them.

## Proposed outcome

Current is a browser-based story game that teaches Python through the Python course. Scholars restore the neighborhood tech center after a storm knocks out the power on their block. Each chapter is a district of the story, and each one teaches a unit from the DPA High School CS Scope and Sequence in order. Chapter 1 is built as a prototype. Chapters 2 and beyond follow after Chapter 1 is tested with scholars.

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

Each chapter opens with short lessons. A lesson explains one idea in plain language and gives an example the scholar can run, change, and run again. The output or error appears right under the example. Scholars learn the tools first, then use them at the checkpoint.

### Checkpoints, hints, and points

A checkpoint runs the scholar's code with scripted inputs and checks the printed lines. Keeper, the crew's voice in the game, translates common Python errors into a plain next step. Hints unlock after a failed run, and each one appears only when the scholar asks for it. The worked solution unlocks after three failed runs and is marked "reviewed," not "earned." Pioneer Points go to the first try, a smaller amount after more attempts, and a small bonus for fixing an error without hints.

### Crew journal

Each chapter ends with two reflection prompts about what the scholar tried first and what they already know. Scholars can copy their entries, and nothing is sent anywhere by the game.

## Affected users and systems

- Scholars, who play on school Chromebooks during class and sometimes at home without reliable internet.
- Jeff, who reviews chapters before classroom use, checks progress, and decides what goes to scholars.
- The browser, which runs the page and the Python runtime.
- Pyodide, the Python runtime, loaded from the jsDelivr CDN.
- The school-approved site where the game is hosted. Not chosen yet.
- The DPA High School CS Scope and Sequence SY26-27, which sets the unit order for each chapter.

## Constraints

- Runs in a browser on a school Chromebook with no install, no plugins, and no admin rights.
- Python runs through Pyodide. Version 1 has no server code.
- Hosting happens only on CodeHS or a site the school has approved.
- Chapter 1 uses only Unit 3 concepts: variables, input, print, str, int, and arithmetic.
- Checkpoints use scripted inputs. Scholars never type into a live prompt during a checkpoint.
- The game collects no personal data. Journal text leaves the page only when a scholar copies it.
- Story text stays free of violence, crime, police, and real people or businesses.
- Scholar-facing text is written at about a 6th grade reading level, with short sentences.
- Not in version 1: accounts, leaderboards or comparisons between scholars, an AI chatbot, graphics beyond text and simple layout, and automatic grades that replace the teacher's judgment.

## Success criteria

1. A scholar opens the approved link on a school Chromebook and reaches the first checkpoint within 20 seconds, with no install and no sign-in.
2. Student code that loops forever stops within 5 seconds, the page stays responsive, and Keeper explains that the code ran too long and suggests checking for a loop that never ends.
3. A checkpoint passes any correct program that prints the expected lines, in any order, and fails a program that hard-codes its output without reading input.
4. Every common error from Chapter 1 shows its matching Keeper line, unknown errors show the Debug First prompt with the raw error, and no Keeper line uses shaming language or the words "wrong" or "failed."
5. Hints appear only after failed runs and only when clicked, and points are awarded exactly as the design specifies, once per checkpoint, no matter how many times the scholar runs it.
6. A scholar's code, points, and journal entries survive a page refresh on the same device, and the game still runs with a note if browser storage is blocked.
7. A full playthrough of Chapter 1 sends no personal data anywhere, and the only network requests are for the Python runtime and the page's own files.
8. Before a chapter reaches scholars, a small group of scholars has played it, their feedback is recorded with the date and grade levels, and the changes are made. Before the game is called done, someone has played Chapter 1 end to end in a real browser on a school Chromebook, with no errors in the console.

## Open questions

- Which school-approved site will host the game, and who sets it up?
- Should lessons be required before a checkpoint, or only available?
- Who sees the crew journal, and how is it shared with the teacher, if at all?
- What progress export does the teacher need, and does it go into the school's gradebook?
- Which scholars will playtest Chapter 1, and how is consent handled?