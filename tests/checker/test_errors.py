"""classify_error: each Keeper rule from a real program, the rule order, and Debug First.

Serves INT-04. Requirements R-14, R-16, R-17, and spec 4.2 and 4.4.
Programs live in tests/fixtures/error-programs.json, shared with the Pyodide parity test.
"""

import json
from pathlib import Path

import checker
import pytest

FIXTURES = json.loads((Path(__file__).parents[1] / "fixtures" / "error-programs.json").read_text())


def run_fixture(program):
    code = "\n".join(program["code"])
    if program.get("mode") == "check":
        result = json.loads(checker.check_student(code, json.dumps(program["sets"])))
        return result["sets"][-1]["error"]
    result = json.loads(checker.run_student(code, json.dumps(program["answers"])))
    return result["error"]


@pytest.mark.parametrize("program", FIXTURES, ids=[p["id"] for p in FIXTURES])
def test_each_program_gets_its_rule(program):
    error = run_fixture(program)
    assert error is not None
    assert error["rule"] == program["rule"]
    assert error["line"] == program["line"]
    for key, value in program.get("detail", {}).items():
        assert error["detail"][key] == value
    if "text" in program:
        assert error["text"] == program["text"]
    if "text_contains" in program:
        assert program["text_contains"] in error["text"]


def test_every_rule_in_spec_4_4_has_a_program():
    rules_with_programs = {p["rule"] for p in FIXTURES}
    # timeout comes from runner.js, not from Python, so Playwright covers it.
    assert rules_with_programs == set(checker.RULES) - {"timeout"}


def test_quote_and_paren_and_name_and_mix_and_text_math_have_two_programs_each():
    for rule in ["quote", "paren", "name", "text-math", "mix", "int-blank"]:
        assert len([p for p in FIXTURES if p["rule"] == rule]) >= 2, rule


# Rule order (R-16).


def by_id(name):
    return next(p for p in FIXTURES if p["id"] == name)


def test_indentation_error_gets_indent_not_syntax():
    assert run_fixture(by_id("indent-first-line"))["type"] == "IndentationError"
    assert run_fixture(by_id("indent-first-line"))["rule"] == "indent"


def test_text_minus_text_gets_text_math_not_mix():
    assert run_fixture(by_id("text-math-subtract"))["rule"] == "text-math"


def test_int_of_empty_gets_int_blank_not_int_text():
    assert run_fixture(by_id("int-blank-empty"))["rule"] == "int-blank"


# R-17: an error not on the list gets Debug First with Python's raw last line.


def test_unknown_error_gets_debug_first_with_the_raw_line():
    error = run_fixture(by_id("debug-first-attribute"))
    assert error["rule"] == "debug-first"
    assert error["type"] == "AttributeError"
    assert error["text"] == "AttributeError: 'str' object has no attribute 'shout'"


# Spec 4.2: text keeps Python's "Did you mean" suggestion.


def test_name_error_text_keeps_did_you_mean():
    error = run_fixture(by_id("name-typo"))
    assert error["text"] == "NameError: name 'nme' is not defined. Did you mean: 'name'?"


def test_eof_check_counts_the_answers_in_the_set():
    error = run_fixture(by_id("eof-check"))
    assert error["detail"] == {"count": 1}


def test_classify_error_works_on_its_own():
    assert checker.classify_error(ZeroDivisionError("division by zero")) == ("zero", {})
    assert checker.classify_error(ValueError("invalid literal for int() with base 10: 'ten'")) == (
        "int-text",
        {"value": "'ten'"},
    )


def test_every_rule_lists_its_placeholders():
    for rule, placeholders in checker.RULES.items():
        assert isinstance(placeholders, list), rule
        assert set(placeholders) <= {"line", "name", "value", "count"}, rule
