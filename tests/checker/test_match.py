"""check_student: in-order matching of printed lines across answer sets.

Serves INT-03. Requirements R-11, R-13, and R-44, and the nine cases in spec 4.3.
"""

import json

import checker

# The sets from Checkpoint 3 in spec section 7.
POWER_SETS = [
    {"answers": ["3", "4"], "expected": ["Lights to check: 12", "Batteries needed: 24"]},
    {"answers": ["5", "2"], "expected": ["Lights to check: 10", "Batteries needed: 20"]},
    {"answers": ["1", "6"], "expected": ["Lights to check: 6", "Batteries needed: 12"]},
]

# The sets from Checkpoint 1.
CREW_SETS = [
    {"answers": ["Jordan"], "expected": ["Crew member: Jordan", "Status: ready"]},
    {"answers": ["Sam Lee"], "expected": ["Crew member: Sam Lee", "Status: ready"]},
    {"answers": ["Ana"], "expected": ["Crew member: Ana", "Status: ready"]},
]


def check(code, sets=POWER_SETS):
    return json.loads(checker.check_student(code, json.dumps(sets)))


def power(prompt_rooms='"How many rooms? "', lights_line='print("Lights to check:", lights)', before=""):
    return (
        before
        + f"rooms = int(input({prompt_rooms}))\n"
        + 'per_room = int(input("Lights in each room? "))\n'
        + "lights = rooms * per_room\n"
        + lights_line
        + "\n"
        + 'print("Batteries needed:", lights * 2)\n'
    )


# The nine cases in spec 4.3.


def test_trailing_spaces_pass():
    assert check(power(lights_line='print("Lights to check: " + str(lights) + "   ")'))["passed"]


def test_blank_line_before_the_expected_lines_passes():
    assert check(power(before="print()\n"))["passed"]


def test_a_different_prompt_passes():
    assert check(power(prompt_rooms='"Rooms? "'))["passed"]


def test_a_capital_letter_does_not_pass():
    result = check(power(lights_line='print("lights to check:", lights)'))
    assert not result["passed"]
    first = result["sets"][0]
    assert first["missing"] == "Lights to check: 12"
    assert first["near"] == {"line": "lights to check: 12", "at": 0}


def test_a_missing_space_does_not_pass():
    result = check(power(lights_line='print("Lights to check:" + str(lights))'))
    assert not result["passed"]
    assert result["sets"][0]["near"] == {"line": "Lights to check:12", "at": 16}


def test_hard_coded_output_does_not_pass_on_set_2():
    result = check('print("Lights to check: 12")\nprint("Batteries needed: 24")')
    assert not result["passed"]
    assert len(result["sets"]) == 2
    assert result["sets"][0]["passed"]
    assert not result["sets"][1]["passed"]
    assert result["sets"][1]["missing"] == "Lights to check: 10"


def test_a_question_printed_before_input_passes():
    assert check(power(before='print("How many rooms are there?")\n', prompt_rooms=""))["passed"]


def test_a_leftover_test_line_passes():
    code = 'name = input("Name: ")\nprint("test", name)\nprint("Crew member:", name)\nprint("Status: ready")'
    assert check(code, CREW_SETS)["passed"]


def test_lines_in_the_opposite_order_do_not_pass():
    code = (
        'rooms = int(input("How many rooms? "))\n'
        'per_room = int(input("Lights in each room? "))\n'
        "lights = rooms * per_room\n"
        'print("Batteries needed:", lights * 2)\n'
        'print("Lights to check:", lights)\n'
    )
    result = check(code)
    assert not result["passed"]
    assert result["sets"][0]["missing"] == "Batteries needed: 24"
    assert result["sets"][0]["near"] is None


# INT-03: any prompt wording passes.


def test_three_prompt_wordings_all_pass():
    for prompt in ['"How many rooms? "', '"Rooms: "', '""']:
        assert check(power(prompt_rooms=prompt))["passed"], prompt


# R-11: spaces at the start of a line, capitals, and punctuation still count.


def test_a_space_at_the_start_of_a_line_counts():
    result = check(power(lights_line='print(" Lights to check:", lights)'))
    assert not result["passed"]
    assert result["sets"][0]["near"] == {"line": " Lights to check: 12", "at": 0}


def test_punctuation_counts():
    result = check(power(lights_line='print("Lights to check", lights)'))
    assert not result["passed"]
    assert result["sets"][0]["near"] == {"line": "Lights to check 12", "at": 15}


def test_a_period_after_a_comma_space_counts():
    code = 'name = input("Name: ")\njob = input("Job: ")\nprint(name, "is on", job, ".")'
    sets = [{"answers": ["Jordan", "wiring"], "expected": ["Jordan is on wiring."]}]
    result = check(code, sets)
    assert not result["passed"]
    assert result["sets"][0]["near"] == {"line": "Jordan is on wiring .", "at": 19}


# INT-03: hard-coded set 1 lines without reading input don't pass, on set 2.


def test_hard_coding_set_1_without_reading_input_does_not_pass():
    code = 'print("Crew member: Jordan")\nprint("Status: ready")'
    result = check(code, CREW_SETS)
    assert not result["passed"]
    assert result["sets"][-1]["answers"] == ["Sam Lee"]


# R-13: Check stops at the first set that doesn't pass and returns what the page shows.


def test_check_stops_at_the_first_set_that_does_not_pass():
    code = 'rooms = input()\nper_room = input()\nprint("Lights to check: 12")\nprint("Batteries needed: 24")'
    result = check(code)
    assert [s["passed"] for s in result["sets"]] == [True, False]
    second = result["sets"][1]
    assert second["answers"] == ["5", "2"]
    assert second["expected"] == ["Lights to check: 10", "Batteries needed: 20"]
    assert second["got"] == ["Lights to check: 12", "Batteries needed: 24"]
    assert second["transcript"][0] == {"prompt": "", "answer": "5"}
    assert second["missing"] == "Lights to check: 10"
    assert second["error"] is None


def test_near_is_null_when_no_line_is_close():
    result = check('print("Hello")', CREW_SETS)
    first = result["sets"][0]
    assert first["missing"] == "Crew member: Jordan"
    assert first["near"] is None


def test_a_program_that_passes_every_set():
    code = 'name = input("Name: ")\nprint("Crew member:", name)\nprint("Status: ready")'
    result = check(code, CREW_SETS)
    assert result["passed"]
    assert len(result["sets"]) == 3
    assert all(s["missing"] is None for s in result["sets"])


def test_an_error_after_the_expected_lines_does_not_pass():
    code = 'name = input("Name: ")\nprint("Crew member:", name)\nprint("Status: ready")\nprint(int(name))'
    result = check(code, CREW_SETS)
    assert not result["passed"]
    assert result["sets"][0]["error"]["rule"] == "int-text"


# R-44: no_input marks a set that didn't pass because the code never calls input().

HARD_CODED_CREW = 'name = "Jordan"\nprint("Crew member:", name)\nprint("Status: ready")'


def test_code_that_never_reads_the_answers_has_no_input_on_the_set_that_does_not_pass():
    result = check(HARD_CODED_CREW, CREW_SETS)
    assert not result["passed"]
    first, second = result["sets"]
    assert first["passed"]
    assert first["no_input"] is False
    assert not second["passed"]
    assert second["no_input"] is True


def test_code_that_calls_input_but_prints_jordan_anyway_has_no_input_false():
    code = 'name = input("Name: ")\nprint("Crew member: Jordan")\nprint("Status: ready")'
    result = check(code, CREW_SETS)
    assert not result["passed"]
    assert result["sets"][-1]["no_input"] is False


def test_a_correct_program_has_no_set_with_no_input():
    code = 'name = input("Name: ")\nprint("Crew member:", name)\nprint("Status: ready")'
    result = check(code, CREW_SETS)
    assert result["passed"]
    assert [s["no_input"] for s in result["sets"]] == [False, False, False]


def test_code_without_input_that_stops_with_an_error_keeps_its_error():
    result = check('print("Crew member:", nme)', CREW_SETS)
    last = result["sets"][-1]
    assert last["error"]["rule"] == "name"
    assert last["no_input"] is False


def test_a_set_with_no_answers_has_no_input_false():
    sets = [{"answers": [], "expected": ["The doors are open."]}]
    result = check('print("The doors are closed.")', sets)
    assert not result["passed"]
    assert result["sets"][0]["no_input"] is False
