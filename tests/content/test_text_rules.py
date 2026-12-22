"""Scholar-facing text rules: words, sentence length, reading level, and coverage.

Serves INT-04. Requirements R-16, R-18, R-37, and R-38. Checks every scholar-facing
string in the chapter files, text/keeper.json, and text/ui.json.
"""

import io
import re
import tokenize
from pathlib import Path

import checker
import pytest
from conftest import GAME
from textstat import textstat  # ty can't see the package-level copies of its methods

MAX_SENTENCE_WORDS = 20
MAX_GRADE = 7
GRADE_CHECK_MIN_WORDS = 10

CODE_SPAN = re.compile(r"`[^`]*`")
PLACEHOLDER = re.compile(r"\{\w+\}")


def code_notes(lines):
    """The text of each # note in code, with its line index."""
    source = "\n".join(lines) + "\n"
    for token in tokenize.generate_tokens(io.StringIO(source).readline):
        if token.type == tokenize.COMMENT:
            yield token.start[0] - 1, token.string.lstrip("#").strip()


def step_code(step):
    """Each piece of code scholars read in a step: the example, the starter, and the solution."""
    for key in ("example", "starter", "solution"):
        if key in step:
            yield key, step[key]["code"]


def chapter_strings(chapter):
    """Every scholar-facing string in a chapter file, with where it came from.

    Code is left out, except the # notes in it, which scholars read too.
    """
    yield "title", chapter["title"]
    yield "unit", chapter["unit"]
    for i, text in enumerate(chapter["intro"]):
        yield f"intro[{i}]", text
    for step in chapter["steps"]:
        sid = step["id"]
        yield f"{sid}.title", step["title"]
        for key in ("story", "body", "task", "hints", "story_passed"):
            for i, text in enumerate(step.get(key, [])):
                yield f"{sid}.{key}[{i}]", text
        if "try_this" in step:
            yield f"{sid}.try_this", step["try_this"]
        for i, text in enumerate(step.get("solution", {}).get("notes", [])):
            yield f"{sid}.solution.notes[{i}]", text
        for key, code in step_code(step):
            for i, note in code_notes(code):
                yield f"{sid}.{key}.code[{i}]", note
    for entry in chapter["journal"]:
        yield f"journal.{entry['id']}", entry["prompt"]
    for i, text in enumerate(chapter["outro"]):
        yield f"outro[{i}]", text


def keeper_strings(keeper):
    for rule, line in keeper["lines"].items():
        if isinstance(line, dict):
            for form, text in line.items():
                yield f"keeper.{rule}.{form}", text
        else:
            yield f"keeper.{rule}", line
    for i, text in enumerate(keeper["debug_first_steps"]):
        yield f"keeper.debug_first_steps[{i}]", text


def ui_strings(ui):
    for key, text in ui.items():
        yield f"ui.{key}", text


@pytest.fixture(scope="session")
def all_strings(chapters, keeper, ui):
    found = []
    for chapter in chapters:
        found += [(f"{chapter['id']}.{where}", text) for where, text in chapter_strings(chapter)]
    found += list(keeper_strings(keeper))
    found += list(ui_strings(ui))
    return found


def test_story_lines_and_code_notes_are_checked(chapters):
    ch1 = next(chapter for chapter in chapters if chapter["id"] == "ch1")
    places = dict(chapter_strings(ch1))
    assert {"c1.story[0]", "c1.story_passed[0]", "c3.story[0]", "c3.story_passed[0]"} <= set(places)
    assert places["c1.starter.code[0]"] == "Ask for the name and save it."
    assert places["c2.starter.code[2]"] == "Print one line with the name and the job."


def test_code_notes_finds_notes_after_code_and_skips_hashes_in_text():
    notes = list(code_notes(["# One.", 'print("#2")  # Two.', "", "    # Three."]))
    assert notes == [(0, "One."), (1, "Two."), (3, "Three.")]


def without_code(text):
    return PLACEHOLDER.sub("", CODE_SPAN.sub("", text))


def sentences(text):
    """Splits prose into sentences. Each code span counts as one word."""
    prose = PLACEHOLDER.sub("x", CODE_SPAN.sub("code", text))
    return [s for s in re.split(r"(?<=[.?:])\s+", prose.strip()) if s]


def word_count(text):
    return len([w for w in text.split() if re.search(r"[A-Za-z0-9]", w)])


# R-18 and R-38: words.


def test_no_exclamation_marks(all_strings):
    assert [where for where, text in all_strings if "!" in CODE_SPAN.sub("", text)] == []


def test_no_wrong_and_no_form_of_fail(all_strings):
    banned = re.compile(r"\bwrong\b|\bfail\w*", re.IGNORECASE)
    assert [(where, text) for where, text in all_strings if banned.search(without_code(text))] == []


def test_story_text_avoids_the_blocklist(chapters):
    words = [
        line.strip().lower()
        for line in (Path(__file__).parent / "blocklist.txt").read_text().splitlines()
        if line.strip() and not line.startswith("#")
    ]
    pattern = re.compile(r"\b(" + "|".join(map(re.escape, words)) + r")\b", re.IGNORECASE)
    found = []
    for chapter in chapters:
        for where, text in chapter_strings(chapter):
            match = pattern.search(without_code(text))
            if match:
                found.append((where, match.group(0)))
    assert found == []


# R-38: sentence length and reading level.


def test_sentences_have_20_words_or_fewer(all_strings):
    long = []
    for where, text in all_strings:
        for sentence in sentences(text):
            if word_count(sentence) > MAX_SENTENCE_WORDS:
                long.append((where, sentence))
    assert long == []


def test_blocks_of_10_words_or_more_score_grade_7_or_below(all_strings):
    hard = []
    for where, text in all_strings:
        prose = without_code(text)
        if word_count(prose) >= GRADE_CHECK_MIN_WORDS:
            grade = textstat.flesch_kincaid_grade(prose)
            if grade > MAX_GRADE:
                hard.append((where, grade, text))
    assert hard == []


def test_the_grade_check_works_offline_and_tells_easy_from_hard():
    easy = "The doors are open. The crew can see the lights. You can run your code now."
    hard = (
        "Notwithstanding considerable organizational complexity, the municipality's "
        "infrastructure rehabilitation necessitated comprehensive interdepartmental coordination."
    )
    assert textstat.flesch_kincaid_grade(easy) <= MAX_GRADE
    assert textstat.flesch_kincaid_grade(hard) > MAX_GRADE


# R-16: keeper.json covers every rule, with only the placeholders its rule fills.


def test_keeper_has_a_line_for_every_rule(keeper):
    assert set(keeper["lines"]) == set(checker.RULES)


def test_each_keeper_line_uses_only_its_placeholders(keeper):
    misused = []
    for rule, line in keeper["lines"].items():
        texts = line.values() if isinstance(line, dict) else [line]
        for text in texts:
            used = set(re.findall(r"\{(\w+)\}", text))
            if not used <= set(checker.RULES[rule]):
                misused.append((rule, sorted(used - set(checker.RULES[rule]))))
    assert misused == []


def test_keeper_lines_with_a_count_have_one_and_other_forms(keeper):
    for rule, line in keeper["lines"].items():
        if isinstance(line, dict):
            assert set(line) == {"one", "other"}, rule


# R-37: every ui.json key the JavaScript asks for exists.

UI_KEY = re.compile(r"[\"'`]([a-z0-9_]+(?:\.[a-z0-9_]+)+)[\"'`]")


def test_every_ui_key_the_javascript_asks_for_exists(ui):
    groups = {key.split(".")[0] for key in ui}
    missing = []
    for path in sorted((GAME / "js").glob("*.js")):
        for key in UI_KEY.findall(path.read_text(encoding="utf-8")):
            if key.split(".")[0] in groups and key not in ui:
                missing.append((path.name, key))
    assert missing == []


def test_the_javascript_builds_no_ui_keys_from_pieces():
    built = re.compile(r"`(?:button|python|status|summary|keeper)\.\$\{")
    assert [p.name for p in (GAME / "js").glob("*.js") if built.search(p.read_text(encoding="utf-8"))] == []
