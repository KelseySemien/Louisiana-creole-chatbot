import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NEGATIVES, SEARCH_TERMS, askedFor, buildIndex, isNegativeMarker, keysFor, partName, search, shownEnglish, shownTerm, simplify, singulars } from "../js/translate.js";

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
  assert.deepEqual(result.words.map((w) => w.word), ["i", "like", "to eat", "fish", "and"]);
  assert.deepEqual(result.missing, ["xylophones"]);
});

test("“no” and “not” are never dropped", () => {
  for (const text of ["I do not like cats", "I don't like cats", "I dont like cats", "How do you say I don't like cats?"]) {
    const result = find(text);
    assert.ok(result.words.some((w) => w.word === "do not"), text);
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

const shownBy = (result) => [...result.entries, ...result.words.flatMap((w) => w.entries)];
const printedBy = (result) => shownBy(result).map((e) => e.printed);

test("“Italian” is held for review, never shown, and not reported as missing from the book", () => {
  const hidden = entries.filter((e) => e.hidden_pending_review);
  assert.deepEqual(hidden.map((e) => e.printed), ["Dégo; dégo"]);
  assert.ok(hidden[0].review_reason);
  for (const text of ["Italian", "ITALIAN!", "Italians", "How do you say Italian?"]) {
    const result = find(text);
    assert.equal(result.kind, "held", text);
    assert.deepEqual(shownBy(result), [], text);
  }
  const sentence = find("an old Italian house");
  assert.deepEqual(sentence.held, ["italian"]);
  assert.equal(sentence.missing.includes("italian"), false);
  assert.equal(shownBy(sentence).some((e) => e.hidden_pending_review), false);
});

test("no search term at all brings up a hidden entry or a hidden meaning", () => {
  for (const key of index.keys()) {
    for (const entry of shownBy(find(key))) {
      assert.ok(!entry.hidden_pending_review, key);
      for (const meaning of entry.hidden_meanings ?? []) assert.ok(!shownEnglish(entry).includes(meaning), key);
    }
  }
});

test("“color” is shown without the meaning that is waiting for review", () => {
  const [entry, ...others] = find("color").entries;
  assert.equal(others.length, 0);
  assert.equal(entry.printed, "koulœr, koulè");
  assert.equal(shownEnglish(entry), "color");
  assert.equal(entry.english, "color, colored (of people)"); // the book's text stays in the data
  assert.equal(find("colors").entries[0], entry);
  assert.equal(find("colored").kind, "held");
  assert.equal(shownEnglish(entries.find((e) => e.printed === "pwason")), "fish");
});

test("negative words find “pa”, shown as the book prints it", () => {
  for (const text of ["not", "don't", "don’t", "dont", "do not", "doesn't", "How do you say not?"]) {
    const result = find(text);
    assert.deepEqual(result.entries.map((e) => [e.printed, e.english, e.source_page]), [["pa", "negative marker", 55]], text);
    assert.ok(isNegativeMarker(result.entries[0]));
  }
  for (const text of ["can't", "cannot", "won't", "isn't", "didn't", "ain't", "wouldn't"]) {
    assert.ok(printedBy(find(text)).includes("pa"), text);
  }
  const pa = entries.find((e) => e.printed === "pa");
  assert.deepEqual(pa.meanings, ["negative marker"]); // "not" is a search term, not added to the book's meaning
});

test("the rest of a negative contraction is still accounted for", () => {
  assert.deepEqual(find("can't").missing, ["can"]);
  assert.deepEqual(find("won't").missing, ["will"]);
});

test("“I don't like dogs” gives separate words, with the negative and the singular", () => {
  for (const text of ["I don't like dogs", "I do not like dogs.", "how do you say I don't like dogs"]) {
    const result = find(text);
    assert.equal(result.kind, "separate-words", text);
    assert.deepEqual(result.words.map((w) => [w.word, w.shownFor]), [["i", null], ["do not", null], ["like", null], ["dogs", "dog"]], text);
    assert.deepEqual(result.missing, [], text);
  }
});

test("negative words that aren't matched can still trigger the warning", () => {
  for (const word of ["nobody", "none", "neither"]) {
    assert.ok(find(`${word} dog`).missing.includes(word), word);
    assert.ok(NEGATIVES.has(word), word);
  }
  // Even if "pa" were taken out of the word list
  const withoutPa = buildIndex(entries.filter((e) => !isNegativeMarker(e)));
  for (const text of ["I don't like dogs", "I can't swim", "it is not a dog"]) {
    assert.ok(search(text, withoutPa).missing.some((word) => NEGATIVES.has(word)), text);
  }
});

test("a simple singular is tried only if the exact word isn't found", () => {
  const cases = { dogs: "dog", houses: "house", horses: "horse", potatoes: "potato", berries: "berry", knives: "knife", leaves: "leaf", "sweet potatoes": "sweet potato" };
  for (const [plural, singular] of Object.entries(cases)) {
    assert.equal(find(plural).shownFor, singular, plural);
    assert.deepEqual(find(plural).entries, find(singular).entries, plural);
  }
  assert.equal(singulars("babies")[0], "baby");
  for (const exact of ["glasses", "shoes", "beans", "always", "boss"]) {
    assert.equal(find(exact).shownFor, null, exact);
    assert.ok(find(exact).entries.length > 0, exact);
  }
});

test("“cats” and “babies” aren't in the book in any form", () => {
  for (const text of ["cats", "cat", "babies", "baby"]) assert.equal(find(text).kind, "none", text);
});

test("singulars don't change words that aren't plurals, and don't guess at spelling", () => {
  for (const word of ["news", "ours", "this", "bus", "glass", "famous", "dogz", "hosue"]) assert.deepEqual(singulars(word), [], word);
});

test("one word never brings up a longer phrase", () => {
  assert.equal(printedBy(find("do")).includes("Kèl djòb to gin/fé?"), false);
  assert.equal(printedBy(find("plant")).includes("margo"), false);
});

test("strong language and rude words are labeled", () => {
  const labeled = (label) => entries.filter((e) => e.label === label).map((e) => e.printed).sort();
  assert.deepEqual(labeled("Strong language"), [
    "baton-mærde", "chu", "enmærdé", "fé (li) shiyé", "kawènn", "klouk", "koké, kok", "lamærd", "Lamærd!", "Mènn tô chu!",
    "pa in lamærd", "shiyé, shiy",
  ].sort());
  assert.deepEqual(labeled("May be rude"), // the book lists "salopri" twice
    ["bounda", "fou pa mal", "Fou tô kam", "gogo", "pé tô (la)boush/(la)djœl", "salopri", "salopri"].sort());
  assert.ok(entries.every((e) => [undefined, "Strong language", "May be rude"].includes(e.label)));
  for (const printed of ["kaka", "pisé, pipi"]) assert.equal(entries.find((e) => e.printed === printed).label, undefined);
  const words = /\b(shit|ass|fuck|genitalia|make love)\b/i;
  for (const e of entries) if (words.test(e.english)) assert.equal(e.label, "Strong language", e.id);
});

test("“thank you” and “thank” find the book's “thanks”", () => {
  for (const text of ["thank you", "Thank you!", "thank you very much", "thank", "How do you say thank you?"]) {
    assert.deepEqual([find(text).shownFor, pages(text)], ["thanks", [["mærsi", 49]]], text);
  }
  assert.equal(find("thanks").shownFor, null);
  assert.deepEqual(find("no thank you").words.map((w) => w.word), ["no", "thank you"]);
});

test("added search terms lead to English the book really has, and never replace an exact match", () => {
  assert.deepEqual(SEARCH_TERMS, {
    "thank you very much": "thanks", "thank you": "thanks", thank: "thanks",
    hi: "hello", bye: "goodbye", kid: "child", am: "to be", is: "to be", are: "to be",
  });
  for (const [term, english] of Object.entries(SEARCH_TERMS)) {
    assert.equal(index.has(term), false, term);
    assert.equal(find(term).shownFor, english, term);
    assert.deepEqual(find(term).entries, find(english).entries, term);
    for (const entry of find(english).entries) assert.ok(entry.meanings.some((m) => m.replace(/ \(.*\)/, "") === english), term);
  }
});

test("everyday phrases find the book's entries", () => {
  const cases = {
    hi: "bonjou(r)", bye: "orévwar", "good night": "bonswa(r)", yeah: "Wi/wé", mom: "moman", dad: "popa",
    grandma: "gran-mær/gran-moman", grandpa: "gran-pær/gran-popa", kids: "zenfan, piti",
    "what's your name": "Ki-çé tô nom?", "nice to meet you": "Mo konten fé lakònésans èk twa", "excuse me": "Èskizé mò",
  };
  for (const [text, printed] of Object.entries(cases)) assert.deepEqual(find(text).entries.map((e) => e.printed), [printed], text);
  assert.deepEqual(find("you're welcome").entries.map((e) => e.printed), ["çé pa aryin", "pa-d-kwa"]);
  // The book has no entry for these whole phrases.
  for (const text of ["I'm sorry", "see you later"]) assert.equal(find(text).kind, "separate-words", text);
});

test("“to” and a verb are one term, and “to” is its own word elsewhere", () => {
  assert.deepEqual(find("I want to eat").words.map((w) => w.word), ["i", "want", "to eat"]);
  const words = find("I want to fish").words;
  assert.deepEqual(words.at(-1).entries.map((e) => e.printed), ["pèshé, pèsh"]); // not "pwason", the animal
  assert.deepEqual(find("to fish").entries.map((e) => e.printed), ["pèshé, pèsh"]);
  assert.deepEqual(find("I go to the store").words.map((w) => w.word), ["i", "go", "to", "store"]);
  assert.deepEqual(find("I go to school").words.map((w) => w.word), ["i", "go", "to", "school"]);
});

test("“am”, “is” and “are” show every “to be” entry with its notes", () => {
  const toBe = [["(d)èt", "to be (inf., imp.)"], ["çé", "to be"], ["yê", "to be (interr., relative)"]];
  for (const [text, word] of [["I am a man", "am"], ["the dog is happy", "is"], ["they are happy", "are"], ["it isn't good", "is"]]) {
    const found = find(text).words.find((w) => w.word === word);
    assert.equal(found.shownFor, "to be", text);
    assert.deepEqual(found.entries.map((e) => [e.printed, shownEnglish(e)]), toBe, text);
  }
});

test("“a” and “an” show the book's “one, a(n)” entry, alone or in a sentence", () => {
  const one = [["in, ènn, œn", "one, a(n)", 37]];
  const details = (found) => found.entries.map((e) => [e.printed, e.english, e.source_page]);
  for (const word of ["a", "an"]) {
    assert.deepEqual(details(find(word)), one, word);
    const sentence = find(`I see ${word} dog`);
    assert.deepEqual(details(sentence.words.find((w) => w.word === word)), one, word);
    assert.deepEqual(sentence.grammar, [], word);
  }
});

test("“the” is a grammar word, not a word missing from the book", () => {
  const result = find("the man and a dog and an egg");
  assert.deepEqual(result.grammar, ["the"]);
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.words.map((w) => w.word), ["man", "and", "a", "dog", "an", "egg"]);
  assert.equal(find("the").kind, "grammar");
  assert.deepEqual(find("the xylophone").missing, ["xylophone"]);
});

test("common irregular plurals find their singular if the book has it", () => {
  const cases = { children: "child", men: "man", women: "woman", people: "person", feet: "foot", geese: "goose" };
  for (const [plural, singular] of Object.entries(cases)) {
    assert.equal(find(plural).shownFor, singular, plural);
    assert.ok(find(plural).entries.length > 0, plural);
    assert.deepEqual(find(plural).entries, find(singular).entries, plural);
  }
  const words = find("my children have big feet").words;
  assert.deepEqual(words.filter((w) => w.shownFor).map((w) => [w.word, w.shownFor]), [["children", "child"], ["feet", "foot"]]);
  // The book prints "Tooth, teeth", so this is an exact match.
  assert.deepEqual([find("teeth").shownFor, pages("teeth")], [null, [["Den", 12]]]);
  // The book has no "mouse".
  for (const text of ["mice", "mouse"]) assert.equal(find(text).kind, "none", text);
});

test("entries the book calls rare come last", () => {
  assert.deepEqual(find("I").entries.map((e) => e.printed), ["mo", "je"]);
  assert.deepEqual(find("I like fish").words[0].entries.map((e) => e.printed), ["mo", "je"]);
  assert.deepEqual(find("rare").entries.map((e) => e.printed), ["rar"]);
});

test("“I” is displayed as a capital", () => {
  assert.equal(shownTerm("i"), "I");
  assert.equal(shownTerm("i like fish and i swim"), "I like fish and I swim");
  assert.equal(shownTerm("in it"), "in it");
});

test("every entry with a meaning can be found by typing that meaning", () => {
  for (const entry of entries.filter((e) => !e.hidden_pending_review)) {
    for (const meaning of entry.meanings) {
      if (entry.hidden_meanings?.includes(meaning)) continue;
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
