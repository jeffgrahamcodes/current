"""run_student: lines, transcript, fresh namespace, line numbers, answers, and output limits.

Serves INT-03 and INT-04. Requirements R-06, R-07, R-14, R-16, and spec 4.2.
"""

import builtins
import json

import checker


def run(code, answers=()):
    return json.loads(checker.run_student(code, json.dumps(list(answers))))


# R-06: each print() becomes a line, and text left without a newline becomes a line.


def test_each_print_becomes_a_line():
    result = run('print("a")\nprint("b")\nprint("c\\nd")')
    assert result["lines"] == ["a", "b", "c", "d"]
    assert result["error"] is None


def test_empty_print_is_a_blank_line():
    assert run('print("a")\nprint()\nprint("b")')["lines"] == ["a", "", "b"]


def test_text_without_newline_before_input_becomes_a_line():
    result = run('print("Name?", end=" ")\nname = input()\nprint(name)', ["Jordan"])
    assert result["lines"] == ["Name? ", "Jordan"]


def test_text_without_newline_at_the_end_becomes_a_line():
    assert run('print("done", end="")')["lines"] == ["done"]


# R-06: prompts go to the transcript, never to the printed lines, in the order they happened.


def test_prompts_never_reach_the_printed_lines():
    result = run('name = input("Name: ")\nprint("Crew member:", name)', ["Jordan"])
    assert result["lines"] == ["Crew member: Jordan"]


def test_transcript_keeps_prompts_answers_and_lines_in_order():
    code = 'print("Sign in")\nname = input("Name: ")\nprint("Hi", name)\njob = input("Job: ")\nprint(job)'
    result = run(code, ["Jordan", "wiring"])
    assert result["transcript"] == [
        {"out": "Sign in"},
        {"prompt": "Name: ", "answer": "Jordan"},
        {"out": "Hi Jordan"},
        {"prompt": "Job: ", "answer": "wiring"},
        {"out": "wiring"},
    ]


def test_input_with_no_prompt_records_an_empty_prompt():
    result = run("x = input()\nprint(x)", ["7"])
    assert result["transcript"][0] == {"prompt": "", "answer": "7"}


# Spec 4.2: each run starts in a fresh namespace.


def test_each_run_starts_fresh():
    assert run("crew = 5")["error"] is None
    second = run("print(crew)")
    assert second["error"]["type"] == "NameError"


def test_scripted_input_does_not_leak_into_builtins():
    original = builtins.input
    run('x = input("a")', ["1"])
    assert builtins.input is original


# R-16: line numbers match the editor, from the last main.py frame.


def test_runtime_error_line_matches_the_editor():
    result = run("a = 1\nb = 2\nprint(a + c)")
    assert result["error"]["line"] == 3


def test_syntax_error_line_matches_the_editor():
    result = run('a = 1\nprint("open)')
    assert result["error"]["line"] == 2


def test_eof_error_points_at_the_main_py_line():
    result = run("a = input()\nb = input()", ["1"])
    assert result["error"]["line"] == 2


# R-14: unread answers are ignored, and one input() too many raises EOFError.


def test_answers_the_program_does_not_read_are_ignored():
    result = run('name = input("Name: ")\nprint(name)', ["Jordan", "extra", "more"])
    assert result["error"] is None
    assert result["lines"] == ["Jordan"]


def test_one_input_too_many_raises_eof():
    result = run('name = input("Name: ")\njob = input("Job: ")', ["Jordan"])
    assert result["error"]["type"] == "EOFError"
    assert result["error"]["rule"] == "eof-try"
    assert result["transcript"][-1] == {"prompt": "Job: ", "answer": None}


# R-07: output stops at 2,000 lines, and separately at 50,000 characters.


def test_output_stops_at_2000_lines():
    result = run('while True:\n    print("x")')
    assert len(result["lines"]) == 2000
    assert result["error"]["rule"] == "too-much"


def test_exactly_2000_lines_is_fine():
    result = run("for i in range(2000):\n    print(i)")
    assert len(result["lines"]) == 2000
    assert result["error"] is None


def test_output_stops_at_50000_characters_on_one_line():
    result = run('print("x" * 60000)')
    assert result["error"]["rule"] == "too-much"
    assert sum(len(line) for line in result["lines"]) <= 50000


def test_output_stops_at_50000_characters_before_2000_lines():
    result = run('while True:\n    print("x" * 100)')
    assert result["error"]["rule"] == "too-much"
    assert len(result["lines"]) < 2000
    assert sum(len(line) + 1 for line in result["lines"]) <= 50000 + 1


def test_output_limit_cannot_be_caught_by_scholar_code():
    code = 'try:\n    while True:\n        print("x")\nexcept Exception:\n    print("caught")'
    result = run(code)
    assert result["error"]["rule"] == "too-much"
    assert "caught" not in result["lines"]
