"""Build data/glossary.json from the book. Run from the project folder:

    pip install pymupdf
    python scripts/make_glossary.py

It copies the glossary (printed pages 21-70) and the two-column word lists in the
lessons (pages 1-20). It never adds or corrects Creole: the only spellings it makes
are the ones the book spells out with its own brackets and slashes.
"""

import json
import re
from pathlib import Path

import pymupdf

PDF = "sources/ti-liv-kreyol-1st-ed.pdf"
OUT = Path("data/glossary.json")
OFFSET = 4  # PDF page = printed page + 4

# Commas in these are part of a sentence, not a list.
SENTENCES = {
    "O nom Pær, é Fis, é Sint Èspri", "Si to…, to sé…", "Si to…, to sa…",
    "Si tem-la jlé, yé va gin laglas", "Mo pèsh dê krab, dê shevrèt, etc.", "Mo sé linmin, mé…",
}
# Grammar notes, not English words someone would look up.
NO_MEANINGS = {"-chin/-kin, -chènn/-kènn"}
# What the app holds back, labels or asks a speaker about. The book's own text is never changed.
# Entries the app never shows until a fluent speaker has reviewed them, and why.
HIDDEN = {"Dégo; dégo": "Resembles an English insult for Italian people."}
# Single meanings the app doesn't show until they are reviewed, and why.
HIDDEN_MEANINGS = {
    "koulœr, koulè": (["colored (of people)"], "In English, calling people “colored” is outdated and offensive."),
}
# Labels shown on entries. A speaker is asked about each one in the review sheet.
LABELS = {
    "Strong language": ["baton-mærde", "chu", "enmærdé", "fé (li) shiyé", "kawènn", "klouk", "koké, kok", "lamærd", "Lamærd!",
                        "Mènn tô chu!", "pa in lamærd", "shiyé, shiy"],
    "May be rude": ["bounda", "fou pa mal", "Fou tô kam", "gogo", "pé tô (la)boush/(la)djœl", "salopri"],
}


def split_outside(text, marks):
    """Split on any of `marks` that is not inside brackets or quote marks."""
    parts, depth, quote, current = [], 0, None, ""
    for i, char in enumerate(text):
        before = text[i - 1] if i else " "
        after = text[i + 1] if i + 1 < len(text) else " "
        if char == "(":
            depth += 1
        elif char == ")":
            depth -= 1
        elif quote is None and char in "'‘\"" and not before.isalnum() and re.search(r"['’\"](\W|$)", text[i + 1:]):
            quote = {"‘": "’"}.get(char, char)
        elif char == quote and not after.isalnum():
            quote = None
        if char in marks and depth == 0 and quote is None:
            parts.append(current)
            current = ""
        else:
            current += char
    return [p.strip() for p in [*parts, current] if p.strip()]


# A bracket touching a letter or hyphen, as in bonjou(r), is a shortened spelling.
# A bracket standing alone, as in "èspær (pou)", is an optional word and is left alone.
SHORT = re.compile(r"(?<=[^\s(])\([^()\s]+\)|\([^()\s]+\)(?=[^\s).,;…])")


def spell_out(text):
    """bonjou(r) -> bonjou, bonjour.  di(s/z) -> dis, diz.  (a)(p)(é) -> apé."""
    groups = SHORT.findall(text)
    if not groups or "#" in text:  # # marks a blank to fill in
        return [text]
    tidy = lambda t: re.sub(r"-{2,}", "-", t).strip()
    if any("/" in g for g in groups):  # a choice of letters: use each one
        return [tidy(SHORT.sub(lambda m: m[0][1:-1].split("/")[i], text, count=1))
                for i in range(len(groups[0][1:-1].split("/")))]
    full = tidy(SHORT.sub(lambda m: m[0][1:-1], text))
    bare = tidy(SHORT.sub("", text))
    if text.endswith(")"):
        bare = bare.rstrip("-")  # asé-(d) -> asé
    # With two or more brackets, only the shortest and longest are certain.
    return [f for f in (bare, full) if f]


def paired(printed, english):
    """Vyé/jœnn = Old/young: a pair of words, not two spellings of one word."""
    slashes = lambda t: re.sub(r"\([^)]*\)", "", t).count("/")
    return 0 < slashes(printed) == slashes(english) and not english.startswith(("there is", "There is"))


def forms(printed, english):
    if printed in SENTENCES or paired(printed, english):
        return [printed]
    found = []
    for part in split_outside(printed, ",;"):
        if re.fullmatch(r"\([^()]+\)", part):
            part = part[1:-1]  # "atlé, (atèl)"
        sides = split_outside(part, "/")
        if len(sides) > 1 and " " in part:
            found.append(part)  # "en lèr/lœr": unclear how far the slash reaches
        else:
            found += [form for side in sides for form in spell_out(side)]
    return list(dict.fromkeys(found))


def meanings(printed, english):
    if printed in NO_MEANINGS:
        return []
    return [english] if printed in SENTENCES else split_outside(english, ",;")


def text_of(words):
    """Join words in reading order. A hyphen at the end of a line joins on."""
    lines = {}
    for w in sorted(words, key=lambda w: (round(w[3]), w[0])):
        lines.setdefault(round(w[3]), []).append(w[4])
    text = ""
    for line in lines.values():
        text += ("" if not text or text.endswith("-") else " ") + " ".join(line)
    return text


def glossary_rows(doc):
    for page in range(21, 71):
        sheet = doc[page + OFFSET - 1]
        rules = []  # the lines drawn between rows
        for y in sorted(d["rect"].y0 for d in sheet.get_drawings() if d["rect"].width > 40):
            if not rules or y - rules[-1] > 4:
                rules.append(y)
        words = sheet.get_text("words")
        for top, bottom in zip(rules, rules[1:]):
            row = [w for w in words if top < (w[1] + w[3]) / 2 < bottom]
            word, part, meaning = (text_of([w for w in row if a <= w[0] < b]) for a, b in ((70, 201), (201, 270), (270, 560)))
            if word and word != "Word":
                yield page, word, part, meaning


def lesson_rows(doc):
    for page in range(1, 21):
        lines = {}
        for w in doc[page + OFFSET - 1].get_text("words"):
            if 52 < w[1] < 740:
                lines.setdefault(round(w[3] / 3), []).append(w)
        for key in sorted(lines):
            line = sorted(lines[key], key=lambda w: w[0])
            text = " ".join(w[4] for w in line)
            if re.match(r"[A-E]: ", text):
                break  # the conversation starts; the book doesn't translate it
            if page <= 2:  # "B – boug   ‘man, guy’   same as English"
                found = re.match(r"\S{1,2} – (\S+) ‘(.+?)’? (?:same|as|like|flipped) ", text)
                if found:
                    yield page, found[1], found[2]
            elif page == 3:  # "21 - vint-é-ènn"
                found = re.match(r"(\d+) [-–] (\S+)$", text)
                if found:
                    yield page, found[2], found[1]
            else:
                column = 299 if page in (7, 8) else 263
                left, right = ([w[4] for w in line if (w[0] < column - 1) == side] for side in (True, False))
                if left and right and abs(next(w[0] for w in line if w[0] >= column - 1) - column) < 2 and line[0][0] < 50 and left[0] != "Lesson":
                    yield page, " ".join(left), " ".join(right)


def entry(number, kind, page, printed, part, english):
    creole, *variants = forms(printed, english)
    made = {
        "id": f"{kind[0]}-{number:04}",
        "creole": creole,
        "variants": variants,
        "printed": printed,
        "part_of_speech": part,
        "english": english,
        "meanings": meanings(printed, english),
        "pair": paired(printed, english),
        "section": kind,
        "source_page": page,
        "also_in_lessons": [],
        "translation_source": "book",
        "speaker_reviewed": False,
    }
    if printed in HIDDEN:
        made["hidden_pending_review"] = True
        made["review_reason"] = HIDDEN[printed]
    if printed in HIDDEN_MEANINGS:
        made["hidden_meanings"], made["review_reason"] = HIDDEN_MEANINGS[printed]
    for label, words in LABELS.items():
        if printed in words:
            made["label"] = label
    return made


def plain(text):
    text = re.sub(r"\([^)]*\)", " ", text.lower().replace("’", "'"))
    return re.sub(r"^(to|the|an?) ", "", " ".join(text.split()).strip(" .!?…"))


def main():
    doc = pymupdf.open(PDF)
    entries = [entry(i, "glossary", *row) for i, row in enumerate(glossary_rows(doc), 1)]
    found = list(entries)
    lessons = list(lesson_rows(doc))
    for i, (page, printed, english) in enumerate(lessons, 1):
        new = entry(i, "lesson", page, printed, None, english)
        spellings = {plain(f) for f in (new["creole"], *new["variants"])}
        # If the glossary already gives this word with this meaning, just note the page.
        same = next((e for e in found if new["meanings"]
                     and spellings <= {plain(f) for f in (e["creole"], *e["variants"])}
                     and {plain(m) for m in new["meanings"]} <= {plain(m) for m in e["meanings"]}), None)
        if same:
            same["also_in_lessons"].append({"source_page": page, "creole": printed, "english": english})
        else:
            entries.append(new)
            found.append(new)

    source = {
        "title": "Ti Liv Kréyòl: A Louisiana Creole Primer",
        "edition": "1st edition, 2017",
        "authors": ["N.A. Wendte", "Oliver Mayeux", "Herbert Wiltz"],
        "rights": "This work is dedicated to the public domain.",
        "file": PDF,
        "page_numbering": "source_page is the page number printed in the book; the PDF page is source_page + 4.",
        "rows_read": {"glossary": sum(e["section"] == "glossary" for e in entries), "lessons": len(lessons)},
        "field_guide": "printed and english are exactly as in the book. creole and variants spell out its brackets and slashes. "
                       "part_of_speech is null where the book gives none. pair marks two words with two meanings, in the same order. "
                       "hidden_pending_review entries and hidden_meanings are not shown in the app; review_reason says why. No entry has been reviewed by a fluent speaker.",
    }
    lines = ",\n".join("  " + json.dumps(e, ensure_ascii=False) for e in entries)
    OUT.write_text('{\n "source": ' + json.dumps(source, ensure_ascii=False, indent=2) + ',\n "entries": [\n' + lines + "\n ]\n}\n",
                   encoding="utf-8", newline="\n")
    print(len(entries), "entries;", source["rows_read"])


if __name__ == "__main__":
    main()
