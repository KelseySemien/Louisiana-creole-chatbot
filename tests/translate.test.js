import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { askedFor, buildIndex, keysFor, partName, search, simplify } from "../js/translate.js";

const { entries } = JSON.parse(readFileSync(new URL("../data/glossary.json", import.meta.url)));
const index = buildIndex(entries);
const find = (text) => search(text, index);
const pages = (text) => find(text).entries.map((e) => [e.printed, e.source_page]);

test("a whole phrase is found first, whatever the capitals and punctuation", () => {
  for (const text of ["good morning", "GOOD MORNING!!!", "  Good   morning. ", "“Good morning”"]) {
    assert.equal(find(text).kind, "phrase", text);
    assert.deepEqual(pages(text), [["bonjou(r)", 25]], text);
  }
  assert.deepEqual(pages("What is your name?"), [["Ki-çé tô nom?", 4]]);
  assert.deepEqual(pages("whats your name"), [["Ki-çé tô nom?", 4]]);
});

test("a word with several translations shows them all", () => {
  assert.equal(find("fish").kind, "word");
  assert.deepEqual(find("fish").entries.map((e) => [e.printed, e.part_of_speech]), [["pèshé, pèsh", "v"], ["pwason", "n"]]);
});

test("questions are answered with the word being asked for", () => {
  const questions = [
    "How do you say dog?", "how do I say “dog” in Creole?", "How would you say the word dog in Kouri-Vini?",
    "What's the Creole word for dog?", "What is dog in Louisiana Creole?", "Translate dog", "dog in creole",
    "Can you tell me how to say dog please?", "translate the word dog into creole",
  ];
  for (const text of questions) {
    assert.equal(askedFor(text), "dog", text);
    assert.deepEqual(pages(text), [["shyin", 63]], text);
  }
  assert.deepEqual(pages("How do you say good morning?"), [["bonjou(r)", 25]]);
  assert.equal(askedFor("How are you?"), null);
  assert.equal(askedFor("How do you say?"), null);
});

test("other text is looked up one word at a time, and every word is accounted for", () => {
  const result = find("I like to eat fish and xylophones");
  assert.equal(result.kind, "separate-words");
  assert.deepEqual(result.words.map((w) => w.word), ["i", "like", "to", "eat", "fish", "and"]);
  assert.deepEqual(result.missing, ["xylophones"]);
});

test("“no” and “not” are never dropped", () => {
  for (const text of ["I do not like cats", "I don't like cats", "I dont like cats", "How do you say I don't like cats?"]) {
    const result = find(text);
    assert.ok([...result.words.map((w) => w.word), ...result.missing].includes("not"), text);
  }
  assert.ok(find("I have no dog").words.some((w) => w.word === "no"));
  assert.deepEqual(pages("I'm not well"), [["Mo pa byin", 4]]);
  assert.deepEqual(pages("I'm well"), [["Mo byin", 4]]);
  assert.equal(simplify("can't won't isn't cannot"), "can not will not is not can not");
});

test("only whole words and whole meanings match", () => {
  assert.equal(find("cat").kind, "none"); // only in “It's raining cats and dogs”
  assert.equal(find("art").kind, "none"); // inside “start” and “heart”
  assert.equal(find("trouble").entries.some((e) => e.english.includes("worth")), false);
  assert.equal(find("name").entries.some((e) => e.english.includes("What is")), false);
});

test("misspellings and words that aren't in the book say so", () => {
  for (const text of ["helo", "dogz", "xylophone", "asdf qwerty"]) {
    const result = find(text);
    assert.equal(result.kind, "none", text);
    assert.deepEqual(result.missing, text.split(" "), text);
  }
});

test("empty input is not a search", () => {
  for (const text of ["", "   ", "?!", "...", "'", "-"]) assert.equal(find(text).kind, "empty", JSON.stringify(text));
});

test("a term that is also a JavaScript property name is just a missing word", () => {
  assert.equal(find("constructor").kind, "none");
  assert.equal(find("__proto__").kind, "none");
});

test("hyphens, brackets and slashes in the book can be typed either way", () => {
  assert.deepEqual(pages("mother-in-law"), pages("mother in law"));
  assert.ok(find("my mother-in-law").words.some((w) => w.word === "mother-in-law"));
  assert.deepEqual(pages("there were"), [["(èn)navé, yé té gin", 21]]);
  assert.ok(keysFor("to look (at)").includes("look") && keysFor("to look (at)").includes("look at"));
});

test("every entry with a meaning can be found by typing that meaning", () => {
  for (const entry of entries) {
    for (const meaning of entry.meanings) {
      const whole = find(meaning.replace(/\([^)]*\)/g, " ").replace(/\/\S+/g, "")); // "was/were": type the first
      if (whole.kind === "empty") continue; // a note in brackets and nothing else
      assert.ok(whole.entries.includes(entry), `${entry.id} ${meaning}`);
    }
  }
});

test("part-of-speech labels are written out", () => {
  assert.equal(partName("n, v"), "noun, verb");
  assert.equal(partName("vphr/adjphr"), "verb phrase, adjective phrase");
  assert.equal(partName(null), null);
  for (const e of entries) if (e.part_of_speech) assert.doesNotMatch(partName(e.part_of_speech), /undefined|\b(n|v|adj|adv|phr)\b/, e.id);
});
