"""Makes game/checker/checker.py importable as `checker`."""

import sys
from pathlib import Path

CHECKER_DIR = Path(__file__).resolve().parents[2] / "game" / "checker"
sys.path.insert(0, str(CHECKER_DIR))
