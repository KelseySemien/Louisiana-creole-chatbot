import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from translator_nltk import NLTK_AVAILABLE, CreoleTranslator  # noqa: E402

# A small fixed vocabulary, so tier tests don't change when the dataset grows.
PAIRS = [
    {"english": "good morning", "creole": "Bonjou"},
    {"english": "thank you", "creole": "Mesi anpil"},
    {"english": "good morning my friend", "creole": "Bonjou mo ami"},
    {"english": "water", "creole": "Dlo"},
    {"english": "bread", "creole": "Pen"},
    {"english": "good", "creole": "Bon"},
    {"english": "no", "creole": "Non"},
    {"english": "and", "creole": "ak"},
]


@pytest.fixture(scope="session", autouse=True)
def require_nltk():
    # Without NLTK the translator runs a different code path; don't test that by accident.
    assert NLTK_AVAILABLE, "install nltk to run these tests"


@pytest.fixture
def translator(tmp_path):
    path = tmp_path / "translations.json"
    path.write_text(json.dumps(PAIRS), encoding="utf-8")
    return CreoleTranslator(str(path))


@pytest.fixture(scope="session")
def real_translator():
    return CreoleTranslator(str(ROOT / "data" / "translations.json"))
