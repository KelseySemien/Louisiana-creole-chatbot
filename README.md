# Learn Kouri-Vini

**[Open the live app](https://kelseysemien.github.io/Louisiana-creole-chatbot/)**

A free web app that teaches first words and phrases in Louisiana Creole
(Kouri-Vini), an endangered language, to complete beginners.

- **One source:** all the Creole comes from one public domain book. If the book
  doesn't have a word, the app says so instead of guessing.
- **AI translation tested, then left out:** two public models were tested on 471
  sentence pairs. AI translation stays out of the app until a fluent speaker rates
  its output. [How it works](https://kelseysemien.github.io/Louisiana-creole-chatbot/#/how-it-works)
  explains the results and their limits.
- **Not reviewed yet:** no fluent speaker has checked the app, so there may be
  mistakes.

[Kelsey Semien](https://github.com/KelseySemien) designed and directed this project and
made the final decisions. AI coding tools wrote the code and ran the tests under
Kelsey's direction.

## What it does

- **Six units**, 92 words and phrases: sounds and numbers, greetings, where
  you're from and what you do, days and months, family, and food.
- **Lessons** that introduce 3 to 5 words at a time, with a sound guide at the
  start of Unit 1.
- **Flashcards**, Creole first or English first. Cards marked "Still learning"
  come back.
- **Quizzes** of 10 questions, with multiple choice and typed answers. Scoring
  80% opens the next unit.
- **A Translate page** that looks English words and phrases up in the book's
  glossary and lesson word lists. See [below](#the-translate-page).
- **Progress** saved in your browser. There are no accounts, and nothing is sent
  anywhere.

## Run it on your computer

You need [Python](https://www.python.org/downloads/), which is used here only to
serve the files. In a terminal, from this folder:

```
python -m http.server 8000
```

Then open <http://localhost:8000>. Press Ctrl+C in the terminal to stop.

Double-clicking `index.html` won't work, because browsers block pages opened that
way from loading the lesson file.

## The Translate page

It works by fixed rules, not AI, and runs in your browser. It tries, in order:

1. **The whole phrase**, such as "good morning".
2. **A single word**, such as "fish". A question like "How do you say dog?" looks
   up the word being asked for. If a word has several translations, all are shown.
3. **Each word separately.** The results are a list, labelled "These are separate
   words, not a translated sentence". Words not found are listed too.

A search has to match a whole meaning in the book. "Cat" finds nothing, because the
book has the word only in "It's raining cats and dogs". Every result shows its part
of speech, if the book gives one, and its page number.

If the exact word isn't found, it tries a simple English singular, such as "dogs" to
"dog" or "children" to "child". It also tries a few everyday words with the same
meaning, such as "thank you" to "thanks", listed in `SEARCH_TERMS` in
`js/translate.js`. It says "Showing results for" when it does either. It doesn't
correct spelling.

In word-by-word results:

- "To eat" is one term and finds only verbs. Elsewhere, "to" is its own word.
- "Am", "is" and "are" show every entry for "to be". The page doesn't choose one.
- "A" and "an" show the book's entry for "one, a(n)".
- "The" is marked as a grammar word the page doesn't cover.

Entries the book calls "rare" come last.

"Not", "don't" and similar words find *pa*, which the book calls a "negative marker"
(page 55). The page explains that *pa* makes a sentence negative, but it doesn't build
negative sentences. If a negative word isn't found, the page warns that the remaining
words can suggest the opposite meaning.

### The word list

`data/glossary.json` has 1,805 entries: all 1,611 rows of the glossary, plus the
lesson word lists. If a lesson repeats a glossary word with the same meaning, the
entry notes both pages. The lessons, flashcards and quizzes don't use this file.

- The text was copied by `scripts/make_glossary.py`, not typed by hand.
- Shortened spellings are written out: `bonjou(r)` becomes *bonjou* and *bonjour*.
  If the book's brackets or slashes could be read in more than one way, only the
  certain spellings are written out, or the entry stays as printed.
- On January 1, 2027, 50 random entries and all 21 entries that run over two lines
  were compared with pictures of the book's pages. There were no differences. A
  sample of 50 can still miss errors in up to about 6% of entries.
- That check covers copying only. No fluent speaker has reviewed the entries.
- The app doesn't show two things until a fluent speaker reviews them: the book's word
  for "Italian", and the meaning "colored (of people)" of the word for "color". Both
  stay in the file, with the reason.
- Twelve entries have a "Strong language" label, and seven have "May be rude".
- `data/glossary-review.csv` is the sheet for the reviewer. Hidden and labeled entries
  come first, then everyday words, then the rest.

## Where the content comes from

All the Creole comes from *Ti Liv Kréyòl: A Louisiana Creole Primer* (1st edition,
2017) by N.A. Wendte, Oliver Mayeux and Herbert Wiltz, who dedicated it to the
public domain. A copy is in `sources/`. The authors were not involved in this app
and have not endorsed it.

Do not add content from the 2020 second edition. Its terms are non-commercial.

## Current limitations

- **No fluent speaker has reviewed the content yet.** Every item is marked
  `speaker_reviewed: false`.
- Three sentences in Unit 6 have English worked out from the book's glossary,
  because the book doesn't translate them. They are labelled in the app and left
  out of quizzes.
- The Translate page knows only the words in one book. Some common words, such as
  "cat" and "baby", aren't listed there as single words.
- There is no audio.
- The app follows one book's spelling. Other communities spell and say things
  differently.
- The sound guide leaves out the book's table of nasal vowels, which has no
  example words.
- Progress stays in one browser and doesn't move between devices.

## Next steps

1. Have a fluent speaker fill in `data/review-list.csv`.
2. Make the corrections in `data/lessons.json`.
3. Add recordings by speakers. The `audio` field is ready, but the app doesn't
   play audio yet.

## How the project is organized

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/` | The app. Plain HTML, CSS and JavaScript |
| `data/lessons.json` | All the lesson content |
| `data/glossary.json` | The word list for the Translate page |
| `data/glossary-review.csv` | The word list as a sheet for a reviewer |
| `data/review-list.csv` | The same content as a sheet for a reviewer |
| `scripts/make-review-list.mjs` | Rebuilds the review sheet after a content change |
| `scripts/make_glossary.py` | Rebuilds the word list from the book. Needs Python and `pymupdf` |
| `scripts/make-glossary-review.mjs` | Rebuilds the word list's review sheet |
| `tests/` | Tests for the app |
| `legacy/` | The original course project, a Python translator with unverified translations |

After changing `data/lessons.json`, run:

```
node scripts/make-review-list.mjs
```

## Run the tests

With [Node.js](https://nodejs.org/) 22 or newer:

```
node --test
```

See `legacy/README.md` for the original project's tests.

## License

The code is under the MIT License. The book is in the public domain.
