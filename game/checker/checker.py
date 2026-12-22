"""Runs scholar code with scripted answers, and checks the printed lines.

The page (through the Python worker) and the pytest tests call the same functions.
Design: docs/spec.md sections 4.2 to 4.4.

- run_student(code, answers_json) runs a lesson example or a Try.
- check_student(code, sets_json) runs a Check, one answer set at a time.
- classify_error(exc) picks the Keeper rule for an error.

All three are plain Python with no packages, so they run the same in Pyodide 0.26.4
and in the local Python 3.12 that pytest uses.
"""

import ast
import builtins
import json
import re
import sys
import traceback

FILENAME = "main.py"
MAX_LINES = 2000
MAX_CHARS = 50000

# Each Keeper rule, in the order classify_error checks them, with the placeholders
# its line in text/keeper.json may use. "timeout" comes from runner.js, and "eof-check"
# and "no-input" from check_student, but they are listed so keeper.json covers them.
RULES = {
    "timeout": [],
    "eof-try": [],
    "eof-check": ["count"],
    "indent": ["line"],
    "curly": ["line"],
    "quote": ["line"],
    "paren": ["line"],
    "syntax": ["line"],
    "capital": ["name", "line", "fix"],
    "name": ["name", "line"],
    "text-math": ["line"],
    "mix": ["line"],
    "int-blank": ["line"],
    "int-text": ["line", "value"],
    "zero": ["line"],
    "too-much": [],
    "debug-first": [],
    "no-input": [],
}

CURLY_QUOTES = "“”‘’"

# A NameError for one of these with a stray capital, such as Print, gets the capital rule.
PUBLIC_BUILTINS = frozenset(name for name in vars(builtins) if not name.startswith("_"))


class OutputLimit(BaseException):
    """Raised when output passes MAX_LINES or MAX_CHARS.

    It is a BaseException, so scholar code with `except Exception` can't catch it.
    """


class _Output:
    """Stands in for sys.stdout. Splits text into lines and keeps the transcript."""

    def __init__(self, transcript):
        self.lines = []
        self.partial = ""
        self.chars = 0
        self.transcript = transcript

    def write(self, text):
        text = str(text)
        room = MAX_CHARS - self.chars
        over = len(text) > room
        if over:
            text = text[:room]
        self.chars += len(text)
        parts = (self.partial + text).split("\n")
        self.partial = parts.pop()
        for line in parts:
            if len(self.lines) >= MAX_LINES:
                raise OutputLimit()
            self._add(line)
        if over:
            raise OutputLimit()
        return len(text)

    def flush(self):
        pass

    def end_partial_line(self):
        """Text left without a newline counts as a line (spec 4.2, step 4)."""
        if self.partial and len(self.lines) < MAX_LINES:
            self._add(self.partial)
        self.partial = ""

    def _add(self, line):
        self.lines.append(line)
        self.transcript.append({"out": line})


def _scripted_input(answers, output, transcript):
    queue = [str(answer) for answer in answers]

    def input(*args):  # stands in for the built-in input()
        if len(args) > 1:
            raise TypeError(f"input expected at most 1 argument, got {len(args)}")
        prompt = str(args[0]) if args else ""
        output.end_partial_line()
        if not queue:
            transcript.append({"prompt": prompt, "answer": None})
            raise EOFError("EOF when reading a line")
        answer = queue.pop(0)
        transcript.append({"prompt": prompt, "answer": answer})
        return answer

    return input


def _main_line(exc):
    """The line number from the last traceback frame in main.py."""
    if isinstance(exc, SyntaxError) and exc.filename == FILENAME:
        return exc.lineno
    line = None
    tb = exc.__traceback__
    while tb is not None:
        if tb.tb_frame.f_code.co_filename == FILENAME:
            line = tb.tb_lineno
        tb = tb.tb_next
    return line


def _last_error_line(exc):
    """Python's own last error line, including any "Did you mean" suggestion."""
    text = "".join(traceback.TracebackException.from_exception(exc).format_exception_only())
    lines = [line for line in text.strip().splitlines() if line.strip()]
    return lines[-1].strip() if lines else type(exc).__name__


_INT_LITERAL = re.compile(r"invalid literal for int\(\) with base \d+: (.*)$", re.DOTALL)


def classify_error(exc):
    """Returns (rule, detail) for an error, using the first rule that matches (spec 4.4)."""
    if isinstance(exc, OutputLimit):
        return "too-much", {}
    if isinstance(exc, EOFError):
        return "eof-try", {}
    if isinstance(exc, SyntaxError):
        return _syntax_rule(exc), {}
    if isinstance(exc, NameError):
        return _name_rule(_missing_name(exc))
    if isinstance(exc, TypeError) and (rule := _math_on_text_rule(str(exc))):
        return rule, {}
    if isinstance(exc, ValueError) and (found := _INT_LITERAL.match(str(exc))):
        return _int_rule(found.group(1))
    if isinstance(exc, ZeroDivisionError):
        return "zero", {}
    return "debug-first", {}


def _syntax_rule(exc):
    if isinstance(exc, IndentationError):
        return "indent"
    if _has_curly_quote(exc):
        return "curly"
    message = exc.msg or ""
    if "unterminated string literal" in message or "unterminated triple-quoted" in message:
        return "quote"
    if "was never closed" in message or "unmatched" in message:
        return "paren"
    return "syntax"


def _has_curly_quote(exc):
    """Python calls a curly quote an invalid character. With a straight quote to open the text
    and a curly one to close it, Python sees a quote that never closes, so look at the line."""
    message = exc.msg or ""
    if message.startswith("invalid character"):
        return any(quote in message for quote in CURLY_QUOTES)
    if "unterminated string literal" in message:
        return any(quote in (exc.text or "") for quote in CURLY_QUOTES)
    return False


def _name_rule(name):
    """capital for a built-in with a stray capital, such as Print, else name."""
    fix = name.lower()
    if fix != name and fix in PUBLIC_BUILTINS:
        return "capital", {"name": name, "fix": fix}
    return "name", {"name": name}


def _missing_name(exc):
    """The name Python couldn't find, read from the message when the error doesn't carry it."""
    name = getattr(exc, "name", None)
    if name is None:
        found = re.search(r"name '([^']+)'", str(exc))
        name = found.group(1) if found else ""
    return name


def _math_on_text_rule(message):
    """text-math for math between two strings, mix for a string with a number, or None."""
    if "'str' and 'str'" in message or "can't multiply sequence by non-int of type 'str'" in message:
        return "text-math"
    if "can only concatenate str" in message:
        return "mix"
    if "unsupported operand" in message and "'str'" in message and ("'int'" in message or "'float'" in message):
        return "mix"
    return None


def _int_rule(shown):
    """int-blank when int() got blank text, else int-text. shown is the text as Python's message quotes it."""
    try:
        value = ast.literal_eval(shown)
    except (ValueError, SyntaxError):
        value = None
    if isinstance(value, str) and value.strip() == "":
        return "int-blank", {}
    return "int-text", {"value": shown}


def _describe(exc):
    rule, detail = classify_error(exc)
    if isinstance(exc, OutputLimit):
        message, text = "", None
    elif isinstance(exc, SyntaxError):
        message, text = exc.msg, _last_error_line(exc)
    else:
        message, text = str(exc), _last_error_line(exc)
    return {
        "type": type(exc).__name__,
        "message": message,
        "line": _main_line(exc),
        "rule": rule,
        "detail": detail,
        "text": text,
    }


def _run(code, answers):
    transcript = []
    output = _Output(transcript)
    scholar_builtins = dict(builtins.__dict__)
    scholar_builtins["input"] = _scripted_input(answers, output, transcript)
    namespace = {"__name__": "__main__", "__builtins__": scholar_builtins}
    error = None
    saved_stdout = sys.stdout
    sys.stdout = output
    try:
        # Running scholar code is the checker's job. It runs in Pyodide in the browser, not on a server.
        exec(compile(code, FILENAME, "exec"), namespace)  # noqa: S102
    except SystemExit:
        pass
    except BaseException as exc:  # noqa: BLE001 - every error goes to Keeper
        error = _describe(exc)
    finally:
        sys.stdout = saved_stdout
    output.end_partial_line()
    return {"lines": output.lines, "transcript": transcript, "error": error}


def run_student(code, answers_json):
    """Runs code with the answers from the Answers box. Returns JSON {lines, transcript, error}."""
    return json.dumps(_run(code, json.loads(answers_json)), ensure_ascii=False)


def _normalize(lines):
    """Drops blank lines and removes spaces at the end of each line. Nothing else changes."""
    return [line.rstrip() for line in lines if line.strip()]


def _loose(line):
    """A line without capitals, spaces, or punctuation, for the near-match pointer."""
    return re.sub(r"[\W_]+", "", line).lower()


def _first_difference(a, b):
    for index, (x, y) in enumerate(zip(a, b)):
        if x != y:
            return index
    return min(len(a), len(b))


def _near(want, printed, start):
    loose_want = _loose(want)
    for line in printed[start:] + printed[:start]:
        if line != want and _loose(line) == loose_want:
            return {"line": line, "at": _first_difference(line, want)}
    return None


def _compare(expected, got):
    """Walks the printed lines once. Each expected line must come after the one before it."""
    printed = _normalize(got)
    position = 0
    for want in _normalize(expected):
        for index in range(position, len(printed)):
            if printed[index] == want:
                position = index + 1
                break
        else:
            return want, _near(want, printed, position)
    return None, None


def _never_asked(transcript):
    return not any("prompt" in entry for entry in transcript)


def check_student(code, sets_json):
    """Runs code once per answer set and stops at the first set that doesn't pass.

    Returns JSON {passed, sets: [{answers, expected, got, transcript, error, passed, missing, near, no_input}]}.
    no_input is true when a set with answers didn't pass, ran with no error, and never called input().
    """
    sets = json.loads(sets_json)
    results = []
    for answer_set in sets:
        run = _run(code, answer_set["answers"])
        error = run["error"]
        if error is not None and error["rule"] == "eof-try":
            error = {**error, "rule": "eof-check", "detail": {"count": len(answer_set["answers"])}}
        missing, near = _compare(answer_set["expected"], run["lines"])
        passed = error is None and missing is None
        no_input = not passed and error is None and bool(answer_set["answers"]) and _never_asked(run["transcript"])
        results.append(
            {
                "answers": answer_set["answers"],
                "expected": answer_set["expected"],
                "got": run["lines"],
                "transcript": run["transcript"],
                "error": error,
                "passed": passed,
                "missing": missing,
                "near": near,
                "no_input": no_input,
            }
        )
        if not passed:
            break
    all_passed = len(results) == len(sets) and all(result["passed"] for result in results)
    return json.dumps({"passed": all_passed, "sets": results}, ensure_ascii=False)
