"""Groundwork check: pytest runs on the same Python as Pyodide 0.26.4."""

import sys


def test_python_matches_pyodide():
    assert sys.version_info[:2] == (3, 12)
