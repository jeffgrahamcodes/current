"""Chapter 1 code uses only Unit 3 ideas: variables, input, print, str, int, and arithmetic.

Requirement R-39. Checks every lesson example, checkpoint starter, and worked solution.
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
