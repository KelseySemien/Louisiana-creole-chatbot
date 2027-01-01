// Checks the glossary file built from the book by scripts/make_glossary.py.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { QUESTIONS, glossaryReviewCsv } from "../scripts/make-glossary-review.mjs";

const { source, entries } = JSON.parse(readFileSync(new URL("../data/glossary.json", import.meta.url)));
const printed = (text) => entries.find((e) => e.printed === text);
const forms = (text) => [printed(text).creole, ...printed(text).variants];

test("every row of the book's glossary and lesson lists is accounted for", () => {
  const glossary = entries.filter((e) => e.section === "glossary");
  const lessonRows = entries.filter((e) => e.section === "lesson").length + entries.flatMap((e) => e.also_in_lessons).length;
  assert.equal(glossary.length, 1611);
  assert.equal(glossary.length, source.rows_read.glossary);
  assert.equal(lessonRows, source.rows_read.lessons);
});

test("every entry has its fields, a real page and no review claim", () => {
  assert.equal(new Set(entries.map((e) => e.id)).size, entries.length);
  for (const e of entries) {
    assert.ok(e.creole && e.printed && e.english, e.id);
    assert.equal(e.speaker_reviewed, false, e.id);
    assert.equal(e.translation_source, "book", e.id);
    const [first, last] = e.section === "glossary" ? [21, 70] : [1, 20];
    assert.ok(e.source_page >= first && e.source_page <= last, e.id);
    assert.equal(e.part_of_speech === null, e.section === "lesson", e.id);
    for (const a of e.also_in_lessons) assert.ok(a.source_page >= 1 && a.source_page <= 20, e.id);
  }
});

test("shortened spellings are written out as the book marks them", () => {
  assert.deepEqual(forms("bonjou(r)"), ["bonjou", "bonjour"]);
  assert.deepEqual(forms("(la)tab"), ["tab", "latab"]);
  assert.deepEqual(forms("di(s/z)"), ["dis", "diz"]);
  assert.deepEqual(forms("bezonn/bézwin"), ["bezonn", "bézwin"]);
  assert.deepEqual(forms("ça-(s)-fé"), ["ça-fé", "ça-s-fé"]);
});

test("optional words and unclear slashes are left as printed", () => {
  for (const text of ["èspær (pou)", "fé (sô) ménaj", "en lèr/lœr", "ki/kèl lèr/lœr"]) assert.deepEqual(forms(text), [text]);
});

test("two words with two meanings are marked as a pair, not as spellings of one word", () => {
  assert.equal(printed("Vyé/jœnn").pair, true);
  assert.deepEqual(forms("Vyé/jœnn"), ["Vyé/jœnn"]);
  assert.equal(printed("bezonn/bézwin").pair, false);
});

test("entries that run over two lines are complete", () => {
  assert.equal(printed("sasakwa").english, "uproar, racket; those who make such noisy disturbances");
  assert.ok(printed("Shak jour gin asé èk sô-chin traka"));
});

test("no letters are used that the book's alphabet doesn't have", () => {
  const strange = entries.flatMap((e) => [e.creole, ...e.variants]).join("").match(/[^\p{L}\d\s'’\-.,!?…_/()#]/gu);
  assert.equal(strange, null);
});

test("the glossary review sheet is up to date", () => {
  const sheet = readFileSync(new URL("../data/glossary-review.csv", import.meta.url), "utf8");
  assert.equal(sheet, glossaryReviewCsv({ entries }), "run: node scripts/make-glossary-review.mjs");
});

test("the review sheet has every entry once, with hidden and labeled ones first", () => {
  const rows = glossaryReviewCsv({ entries }).trim().split("\r\n").slice(1);
  const column = (i) => rows.map((row) => row.split(",")[i]);
  assert.deepEqual([...column(1)].sort(), entries.map((e) => e.id).sort());
  const groups = column(2).filter((why, i, all) => why !== all[i - 1]);
  assert.deepEqual(groups, ["Hidden", "Labeled", "Everyday word", "In a lesson word list", "Rest of the glossary"]);
  for (const text of Object.keys(QUESTIONS)) assert.ok(printed(text), text);
});

test("the review sheet asks the speaker about every labeled word, and the two left unlabeled", () => {
  const rows = glossaryReviewCsv({ entries }).trim().split("\r\n");
  const asks = (e) => rows.find((row) => row.split(",")[1] === e.id).includes("?");
  for (const e of entries.filter((e) => e.label)) assert.ok(asks(e), e.printed);
  for (const text of ["kaka", "pisé, pipi"]) assert.ok(QUESTIONS[text] && asks(printed(text)), text);
});
