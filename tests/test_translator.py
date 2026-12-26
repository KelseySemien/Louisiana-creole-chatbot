import pytest

UNKNOWN = "Mo pa konprann (I don't understand)"


# Tier 1: exact match

def test_exact_phrase(translator):
    assert translator.translate("thank you") == ("Mesi anpil", 1.0)


def test_exact_match_ignores_case_and_surrounding_space(translator):
    assert translator.translate("  THANK You  ") == ("Mesi anpil", 1.0)


def test_exact_match_on_real_dataset(real_translator):
    assert real_translator.translate("hello") == ("Bonjour", 1.0)


# Tier 2: a known phrase inside a longer sentence

def test_phrase_within_sentence(translator):
    assert translator.translate("well thank you so much") == ("Mesi anpil", 0.85)


def test_longest_phrase_wins(translator):
    result = translator.translate("oh good morning my friend today")
    assert result == ("Bonjou mo ami", 0.85)


# Tier 3: word by word

def test_word_by_word_keeps_input_order(translator):
    assert translator.translate("bread water") == ("Pen Dlo", pytest.approx(0.6))


def test_word_by_word_lower_confidence_with_unknown_words(translator):
    # Tokens: "zebra", "water" -> half matched -> 0.3 + 0.5 * 0.3
    assert translator.translate("zebra water") == ("Dlo", pytest.approx(0.45))


def test_stopwords_are_not_counted_against_confidence(translator):
    assert translator.translate("the water") == ("Dlo", pytest.approx(0.6))


# Unknown and empty input

def test_unknown_input(translator):
    assert translator.translate("zebra quantum") == (UNKNOWN, 0.0)


@pytest.mark.parametrize("text", ["", "   ", None])
def test_empty_input(translator, text):
    assert translator.translate(text) == ("No input provided", 0.0)


# Negation

def test_negation_is_not_dropped(translator):
    translation, _ = translator.translate("no water")
    assert translation == "Non Dlo"


def test_stopword_with_a_dictionary_entry_is_kept(translator):
    assert translator.translate("bread and water")[0] == "Pen ak Dlo"


def test_untranslatable_negator_is_not_silently_dropped(translator):
    # "not" has no entry. The old behaviour returned "Bon" (affirmative).
    assert translator.translate("not good") == (UNKNOWN, 0.0)


@pytest.mark.parametrize("text", ["never water", "i cannot find bread"])
def test_other_untranslatable_negators_refuse(translator, text):
    assert translator.translate(text) == (UNKNOWN, 0.0)


# Known bugs. strict=True makes these fail once a bug is fixed, so the
# marker gets removed and they become ordinary regression tests.


@pytest.mark.xfail(strict=True, reason="phrase tier matches input that is a fragment of a phrase")
def test_single_letter_is_not_a_confident_match(translator):
    assert translator.translate("a") == (UNKNOWN, 0.0)


@pytest.mark.xfail(strict=True, reason="phrase tier ignores word boundaries")
def test_phrase_does_not_match_inside_other_words(translator):
    # "thank youth" contains the characters of "thank you"
    assert translator.translate("thank youth") == (UNKNOWN, 0.0)
