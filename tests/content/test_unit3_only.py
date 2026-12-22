"""Chapter 1 code uses only Unit 3 ideas: variables, input, print, str, int, and arithmetic.

Requirement R-39. Checks every lesson example, checkpoint starter, and worked solution, and that
each checkpoint uses only what the lessons before it teach.
"""

import ast

import pytest

ALLOWED_CALLS = {"input", "print", "str", "int"}
ALLOWED_NODES = (
    ast.Module,
    ast.Expr,
    ast.Assign,
    ast.Name,
    ast.Load,
    ast.Store,
    ast.Call,
    ast.Constant,
    ast.BinOp,
    ast.UnaryOp,
    ast.Add,
    ast.Sub,
    ast.Mult,
    ast.Div,
    ast.FloorDiv,
    ast.Mod,
    ast.Pow,
    ast.USub,
    ast.UAdd,
)


def chapter_1_programs(chapters):
    chapter = next(c for c in chapters if c["id"] == "ch1")
    for step in chapter["steps"]:
        if step["kind"] == "lesson":
            yield f"{step['id']} example", step["example"]["code"]
        else:
            yield f"{step['id']} starter", step["starter"]["code"]
            yield f"{step['id']} solution", step["solution"]["code"]


def unit3_problems(source):
    tree = ast.parse(source)
    problems = []
    assigned = set()
    for statement in tree.body:
        for node in ast.walk(statement):
            if not isinstance(node, ALLOWED_NODES):
                problems.append(f"line {getattr(node, 'lineno', '?')}: {type(node).__name__} is past Unit 3")
            if isinstance(node, ast.Call):
                if not isinstance(node.func, ast.Name) or node.func.id not in ALLOWED_CALLS:
                    problems.append(f"line {node.lineno}: calls something other than {sorted(ALLOWED_CALLS)}")
                if node.keywords:
                    problems.append(f"line {node.lineno}: uses keyword arguments")
            if isinstance(node, ast.Constant) and not isinstance(node.value, (str, int, float)):
                problems.append(f"line {node.lineno}: constant {node.value!r}")
            if (
                isinstance(node, ast.Name)
                and isinstance(node.ctx, ast.Load)
                and node.id not in assigned
                and node.id not in ALLOWED_CALLS
            ):
                problems.append(f"line {node.lineno}: uses {node.id} before setting it")
        if isinstance(statement, ast.Assign):
            for target in statement.targets:
                if isinstance(target, ast.Name):
                    assigned.add(target.id)
                else:
                    problems.append(f"line {statement.lineno}: assigns to something other than a name")
    return problems


def test_chapter_1_code_uses_only_unit_3(chapters):
    found = {}
    for name, lines in chapter_1_programs(chapters):
        problems = unit3_problems("\n".join(lines))
        if problems:
            found[name] = problems
    assert found == {}


# What each Chapter 1 lesson teaches, from spec 7. "join" is + on text. "math" is any other
# operator, or + on numbers. If a lesson changes what it teaches, change this map with spec 7.
LESSON_IDEAS = {
    "l1": {"print", "variables"},
    "l2": {"input"},
    "l4": {"join"},
    "l3": {"int", "str", "math"},
}


def is_text(node, text_names):
    """True when an expression gives text: a string, input(), str(), a text variable, or text joined with +."""
    if isinstance(node, ast.Constant):
        return isinstance(node.value, str)
    if isinstance(node, ast.Name):
        return node.id in text_names
    if isinstance(node, ast.Call):
        return isinstance(node.func, ast.Name) and node.func.id in ("input", "str")
    if isinstance(node, ast.BinOp) and isinstance(node.op, ast.Add):
        return is_text(node.left, text_names) or is_text(node.right, text_names)
    return False


def idea_of(node, text_names):
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
        return node.func.id
    if isinstance(node, ast.Assign):
        return "variables"
    if isinstance(node, ast.BinOp):
        return "join" if isinstance(node.op, ast.Add) and is_text(node, text_names) else "math"
    if isinstance(node, ast.UnaryOp):
        return "math"
    return None


def ideas_used(source):
    """The Chapter 1 ideas a program uses, from LESSON_IDEAS."""
    used = set()
    text_names = set()
    for statement in ast.parse(source).body:
        used |= {idea_of(node, text_names) for node in ast.walk(statement)} - {None}
        if isinstance(statement, ast.Assign) and is_text(statement.value, text_names):
            text_names |= {target.id for target in statement.targets if isinstance(target, ast.Name)}
    return used


def taught_before(chapter):
    """For each checkpoint, what the lessons before it teach."""
    taught = set()
    before = {}
    for step in chapter["steps"]:
        if step["kind"] == "lesson":
            taught = taught | LESSON_IDEAS[step["id"]]
        else:
            before[step["id"]] = taught
    return before


def test_the_map_covers_every_chapter_1_lesson(chapters):
    chapter = next(c for c in chapters if c["id"] == "ch1")
    assert {step["id"] for step in chapter["steps"] if step["kind"] == "lesson"} == set(LESSON_IDEAS)


def test_what_each_chapter_1_checkpoint_may_use(chapters):
    before = taught_before(next(c for c in chapters if c["id"] == "ch1"))
    assert before["c1"] == {"print", "variables", "input"}
    assert before["c2"] == before["c1"] | {"join"}
    assert before["c3"] == before["c2"] | {"int", "str", "math"}


def test_each_checkpoint_uses_only_what_the_lessons_before_it_teach(chapters):
    chapter = next(c for c in chapters if c["id"] == "ch1")
    before = taught_before(chapter)
    found = {}
    for step in chapter["steps"]:
        if step["kind"] != "checkpoint":
            continue
        for part in ("starter", "solution"):
            extra = ideas_used("\n".join(step[part]["code"])) - before[step["id"]]
            if extra:
                found[f"{step['id']} {part}"] = sorted(extra)
    assert found == {}


def test_each_lesson_example_uses_only_what_it_and_the_lessons_before_it_teach(chapters):
    chapter = next(c for c in chapters if c["id"] == "ch1")
    taught = set()
    found = {}
    for step in chapter["steps"]:
        if step["kind"] == "lesson":
            taught |= LESSON_IDEAS[step["id"]]
            extra = ideas_used("\n".join(step["example"]["code"])) - taught
            if extra:
                found[step["id"]] = sorted(extra)
    assert found == {}


def test_the_map_tells_the_ideas_apart():
    c1_with_plus = 'name = input("Name: ")\nprint("Crew member: " + name)'
    assert ideas_used(c1_with_plus) - {"print", "variables", "input"} == {"join"}
    assert ideas_used('name = input("Name: ")\njob = input("Job: ")\nprint(name + job)') >= {"join"}
    assert "math" in ideas_used("rooms = int(input())\nprint(rooms + 1)")
    assert "join" not in ideas_used("rooms = int(input())\nprint(rooms + 1)")
    assert ideas_used('print(-1, "a")') == {"print", "math"}


@pytest.mark.parametrize(
    "source",
    [
        "if True:\n    print(1)",
        "for i in range(3):\n    print(i)",
        'print(len("abc"))',
        'name = "a"\nprint(name.upper())',
        'print("a", end="")',
        "print(f'{1}')",
        "print(x)",
    ],
)
def test_the_allow_list_catches_ideas_past_unit_3(source):
    assert unit3_problems(source)
