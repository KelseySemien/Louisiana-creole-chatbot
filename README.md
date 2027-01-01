# Learn Kouri-Vini

A small web app that teaches first words and phrases in Louisiana Creole
(Kouri-Vini) to complete beginners.

## What it does

- **Six units**, 92 words and phrases: sounds and numbers, greetings, where
  you're from and what you do, days and months, family, and food.
- **Lessons** that introduce 3 to 5 words at a time, with a sound guide at the
  start of Unit 1.
- **Flashcards**, Creole first or English first. Cards marked "Still learning"
  come back.
- **Quizzes** of 10 questions, with multiple choice and typed answers. Scoring
  80% opens the next unit.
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
| `data/review-list.csv` | The same content as a sheet for a reviewer |
| `scripts/make-review-list.mjs` | Rebuilds the review sheet after a content change |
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
