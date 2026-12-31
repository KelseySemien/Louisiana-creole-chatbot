# Original course project (kept for reference)

This was my original course project: a small rule-based English to Louisiana
Creole translator written in Python for an NLP class.

**Its translations are unverified.** Many entries in `data/translations.json` are
standard French or were never checked, so please don't learn from them. The
learning app in the main folder does not use anything in here.

## Run it

From this `legacy` folder:

```
pip install -r requirements.txt
python src/translator_nltk.py
```

## Run its tests

From the main folder:

```
pip install -r legacy/requirements.txt pytest
python -m nltk.downloader punkt punkt_tab stopwords
pytest legacy/tests
```
