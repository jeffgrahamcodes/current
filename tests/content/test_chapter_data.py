"""Chapter files: shape, answer sets, reference solutions, and examples.

Serves INT-03. Requirements R-08, R-12, R-14, R-19, R-20, R-23, R-42, R-43, and spec 5.1.
"""

import json

import checker
from conftest import GAME, chapter_files, load_json


def code_of(lines):
    return "\n".join(lines)


def checkpoints(chapter):
    return [step for step in chapter["steps"] if step["kind"] == "checkpoint"]


def lessons(chapter):
    return [step for step in chapter["steps"] if step["kind"] == "lesson"]


def is_text_list(value):
    return isinstance(value, list) and all(isinstance(item, str) for item in value)


def chapter_1(chapters):
    return next(chapter for chapter in chapters if chapter["id"] == "ch1")


def lines_of_code(lines):
    """Lines that aren't blank and aren't notes."""
    return len([line for line in lines if line.strip() and not line.lstrip().startswith("#")])


# Shape (spec 5.1).


def test_every_file_in_the_index_exists():
    index = load_json(GAME / "chapters" / "index.json")
    assert index["chapters"], "the index lists no chapters"
    for path in chapter_files():
        assert path.exists(), path


def test_chapter_ids_are_unique(chapters):
    ids = [chapter["id"] for chapter in chapters]
    assert len(ids) == len(set(ids))


def test_each_chapter_has_the_shape_in_spec_5_1(chapters):
    for chapter in chapters:
        assert isinstance(chapter["id"], str)
        assert isinstance(chapter["number"], int)
        assert isinstance(chapter["title"], str) and chapter["title"]
        assert isinstance(chapter["unit"], str)
        assert is_text_list(chapter["intro"]) and chapter["intro"]
        assert is_text_list(chapter["outro"]) and chapter["outro"]
        assert isinstance(chapter["steps"], list) and chapter["steps"]
        for step in chapter["steps"]:
            assert step["kind"] in ("lesson", "checkpoint"), step["id"]
            assert isinstance(step["title"], str) and step["title"]
            if step["kind"] == "lesson":
                assert is_text_list(step["body"]) and step["body"]
                assert is_text_list(step["example"]["code"]) and step["example"]["code"]
                assert is_text_list(step["example"]["answers"])
                assert isinstance(step["try_this"], str) and step["try_this"]
            else:
                assert is_text_list(step["task"]) and step["task"]
                assert is_text_list(step["starter"]["code"])
                assert is_text_list(step["starter"]["answers"])
                assert isinstance(step["example_run"], list) and step["example_run"]
                for entry in step["example_run"]:
                    assert set(entry) in ({"out"}, {"prompt", "answer"}), entry
                for answer_set in step["sets"]:
                    assert is_text_list(answer_set["answers"])
                    assert is_text_list(answer_set["expected"]) and answer_set["expected"]
                assert is_text_list(step["hints"])
                assert is_text_list(step["solution"]["code"])
                assert is_text_list(step["solution"]["notes"])
        for entry in chapter["journal"]:
            assert isinstance(entry["id"], str)
            assert isinstance(entry["prompt"], str) and entry["prompt"]


def test_step_ids_are_unique(chapters):
    for chapter in chapters:
        ids = [step["id"] for step in chapter["steps"]] + [entry["id"] for entry in chapter["journal"]]
        assert len(ids) == len(set(ids)), chapter["id"]
        assert "journal" not in ids


# Answer sets and reference solutions (R-12, INT-03).


def test_each_checkpoint_has_at_least_2_sets_and_chapter_1_has_3(chapters):
    for chapter in chapters:
        for step in checkpoints(chapter):
            assert len(step["sets"]) >= 2, step["id"]
            if chapter["id"] == "ch1":
                assert len(step["sets"]) == 3, step["id"]


def test_no_two_sets_expect_the_same_lines(chapters):
    for chapter in chapters:
        for step in checkpoints(chapter):
            expected = [tuple(s["expected"]) for s in step["sets"]]
            assert len(expected) == len(set(expected)), step["id"]


def test_each_reference_solution_passes_every_set(chapters):
    for chapter in chapters:
        for step in checkpoints(chapter):
            result = json.loads(checker.check_student(code_of(step["solution"]["code"]), json.dumps(step["sets"])))
            assert result["passed"], (step["id"], result["sets"][-1])
            assert len(result["sets"]) == len(step["sets"])


def test_printing_set_1_lines_does_not_pass(chapters):
    for chapter in chapters:
        for step in checkpoints(chapter):
            hard_coded = "\n".join(f"print({json.dumps(line)})" for line in step["sets"][0]["expected"])
            result = json.loads(checker.check_student(hard_coded, json.dumps(step["sets"])))
            assert not result["passed"], step["id"]


# Examples (R-08, R-14).


def test_each_lesson_example_runs_with_its_sample_answers(chapters):
    for chapter in chapters:
        for step in lessons(chapter):
            result = json.loads(
                checker.run_student(code_of(step["example"]["code"]), json.dumps(step["example"]["answers"]))
            )
            assert result["error"] is None, (step["id"], result["error"])
            assert result["lines"], step["id"]


def test_each_reference_solution_runs_with_the_starter_answers(chapters):
    for chapter in chapters:
        for step in checkpoints(chapter):
            result = json.loads(
                checker.run_student(code_of(step["solution"]["code"]), json.dumps(step["starter"]["answers"]))
            )
            assert result["error"] is None, (step["id"], result["error"])


def test_each_example_run_matches_the_reference_solution(chapters):
    for chapter in chapters:
        for step in checkpoints(chapter):
            answers = [entry["answer"] for entry in step["example_run"] if "prompt" in entry]
            result = json.loads(checker.run_student(code_of(step["solution"]["code"]), json.dumps(answers)))
            assert result["transcript"] == step["example_run"], step["id"]


# Hints, solutions, and the journal (R-19, R-20, R-23).


def test_each_checkpoint_has_3_hints_and_a_worked_solution(chapters):
    for chapter in chapters:
        for step in checkpoints(chapter):
            assert len(step["hints"]) == 3, step["id"]
            assert step["solution"]["code"], step["id"]
            assert len(step["solution"]["notes"]) >= 1, step["id"]


def test_each_chapter_has_2_journal_prompts(chapters):
    for chapter in chapters:
        assert len(chapter["journal"]) == 2, chapter["id"]


# Step order (spec 7): lessons and checkpoints take turns.


def test_chapter_1_steps_run_in_the_order_in_spec_7(chapters):
    steps = [step["id"] for step in chapter_1(chapters)["steps"]]
    assert steps == ["l1", "l2", "c1", "l4", "c2", "l3", "c3"]


# Story lines (R-42).


def test_each_checkpoint_has_story_lines_for_opening_and_passing(chapters):
    for chapter in chapters:
        for step in checkpoints(chapter):
            assert is_text_list(step["story"]) and step["story"], step["id"]
            assert is_text_list(step["story_passed"]) and step["story_passed"], step["id"]
            assert all(text.strip() for text in step["story"] + step["story_passed"]), step["id"]


# Starters (R-43).


def test_each_starter_has_the_first_sets_answers(chapters):
    for chapter in chapters:
        for step in checkpoints(chapter):
            assert step["starter"]["answers"] == step["sets"][0]["answers"], step["id"]


def test_each_starter_runs_with_its_answers_and_no_error(chapters):
    for chapter in chapters:
        for step in checkpoints(chapter):
            result = json.loads(
                checker.run_student(code_of(step["starter"]["code"]), json.dumps(step["starter"]["answers"]))
            )
            assert result["error"] is None, (step["id"], result["error"])


def test_no_starter_passes_a_check_as_it_is(chapters):
    for chapter in chapters:
        for step in checkpoints(chapter):
            result = json.loads(checker.check_student(code_of(step["starter"]["code"]), json.dumps(step["sets"])))
            assert not result["passed"], step["id"]


def test_starters_fade_and_the_last_is_empty(chapters):
    for chapter in chapters:
        starters = [step["starter"]["code"] for step in checkpoints(chapter)]
        counts = [lines_of_code(code) for code in starters]
        assert counts == sorted(counts, reverse=True), (chapter["id"], counts)
        assert starters[-1] == [], chapter["id"]


def test_chapter_1_starters_go_from_notes_and_code_to_notes_only_to_nothing(chapters):
    c1, c2, c3 = [step["starter"]["code"] for step in checkpoints(chapter_1(chapters))]
    assert lines_of_code(c1) >= 1
    assert len(c1) > lines_of_code(c1)
    assert c2 and lines_of_code(c2) == 0
    assert c3 == []
