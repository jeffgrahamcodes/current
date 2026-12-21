"""Shared setup for the content tests: the checker, the chapter files, and the text files.

The reading-level check uses textstat. For English, textstat looks words up in the CMU
pronouncing dictionary, which it downloads through nltk on first use. These tests stay
offline: syllables come from Pyphen's bundled hyphenation dictionary instead, and any
attempt to open a network connection fails the test run.
"""

import json
import socket
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
GAME = ROOT / "game"
sys.path.insert(0, str(GAME / "checker"))

import textstat.backend.counts._count_syllables as _syllables  # noqa: E402

_syllables.get_cmudict = lambda lang: None


def _no_network(*args, **kwargs):
    raise RuntimeError("The content tests must not use the network.")


socket.socket.connect = _no_network
socket.create_connection = _no_network


def load_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def chapter_files():
    index = load_json(GAME / "chapters" / "index.json")
    return [GAME / "chapters" / name for name in index["chapters"]]


@pytest.fixture(scope="session")
def chapters():
    return [load_json(path) for path in chapter_files()]


@pytest.fixture(scope="session")
def keeper():
    return load_json(GAME / "text" / "keeper.json")


@pytest.fixture(scope="session")
def ui():
    return load_json(GAME / "text" / "ui.json")
