import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import nltk  # noqa: E402

# The translator needs all three. CI downloads the same set.
NLTK_RESOURCES = {
    "punkt": "tokenizers/punkt",
    "punkt_tab": "tokenizers/punkt_tab",
    "stopwords": "corpora/stopwords",
}


def _ensure_nltk_data():
    missing = []
    for package, path in NLTK_RESOURCES.items():
        try:
            nltk.data.find(path)
        except LookupError:
            nltk.download(package, quiet=True)
            try:
                nltk.data.find(path)
            except LookupError:
                missing.append(package)
    if missing:
        raise pytest.UsageError(
            f"NLTK data missing and could not be downloaded: {', '.join(missing)}. "
            f"Run: python -m nltk.downloader {' '.join(NLTK_RESOURCES)}"
        )


# Must run before translator_nltk is imported: it loads stopwords at construction.
_ensure_nltk_data()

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
