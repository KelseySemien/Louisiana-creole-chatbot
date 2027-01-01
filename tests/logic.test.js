import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as L from "../js/logic.js";

const data = JSON.parse(readFileSync(new URL("../data/lessons.json", import.meta.url), "utf8"));
const words = L.allCreoleWords(data);
const find = (creole) => data.units.flatMap((u) => u.items).find((i) => i.creole === creole);
const creole = (typed, word) => L.checkCreole(typed, find(word), words);
const english = (typed, word) => L.checkEnglish(typed, find(word)).correct;

// Repeatable "random" numbers, so a failure can be reproduced.
function seeded(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const eachQuiz = (check) => {
  for (const unit of data.units) for (let s = 1; s <= 300; s++) check(L.buildQuiz(unit, seeded(s)), unit);
};

test("capitals, spaces and end punctuation are ignored", () => {
  assert.equal(creole("  bonjou! ", "Bonjou").reason, "exact");
  assert.equal(creole("MÆRSI.", "Mærsi").reason, "exact");
});

test("listed variants are accepted", () => {
  assert.equal(creole("wé", "Wi").reason, "exact");
  assert.equal(creole("moman", "Mær").reason, "exact");
});

test("wrong and empty answers are rejected", () => {
  for (const typed of ["", "   ", "?", "bonswa"]) assert.equal(creole(typed, "Bonjou").correct, false, typed);
});

test("missing accents are accepted and reported", () => {
  const cases = [["orevwar", "Orévwar"], ["maersi", "Mærsi"], ["soer", "Sœr"], ["garcon", "Garçon"], ["bene", "béñé"]];
  for (const [typed, word] of cases) {
    const result = creole(typed, word);
    assert.deepEqual([result.correct, result.reason, result.matched], [true, "accents", word], typed);
  }
});

test("accents are required when dropping them gives another word", () => {
  const make = (id, form) => ({ id, creole: form, variants: [], english: id });
  const a = make("a", "pé"), b = make("b", "pè");
  const set = L.allCreoleWords({ units: [{ items: [a, b] }] });
  assert.equal(L.checkCreole("pé", a, set).correct, true);
  for (const typed of ["pe", "pè"]) {
    const result = L.checkCreole(typed, a, set);
    assert.deepEqual([result.correct, result.reason], [false, "accents-required"], typed);
  }
});

test("no accent-only slip in the real list can match a different word", () => {
  const items = data.units.flatMap((u) => u.items).filter(L.canTypeCreole);
  for (const item of items) for (const word of words) {
    const result = L.checkCreole(word, item, words);
    if (result.correct) assert.ok(L.creoleForms(item).map(L.normalize).includes(word), `${word} for ${item.creole}`);
  }
});

test("any listed English meaning is accepted", () => {
  for (const typed of ["wife", "Woman", "wife, woman", "woman or wife", "a woman"]) assert.ok(english(typed, "Fenm"), typed);
  assert.ok(english("eat", "Manjé") && english("to eat", "Manjé"));
  assert.ok(english("city", "Lavil") && english("New Orleans", "Lavil"));
  assert.ok(english("cousin", "Kouzin") && english("7", "sèt") && english("mom", "Mær"));
  for (const typed of ["", "to", "man", "wife, man"]) assert.equal(english(typed, "Fenm"), false, typed);
});

test("quizzes have 10 different questions of every kind", () => {
  eachQuiz((quiz, unit) => {
    assert.equal(quiz.length, 10);
    assert.equal(new Set(quiz.map((q) => q.item.id)).size, 10);
    assert.ok(quiz.some((q) => q.type === "typed"), unit.id);
    for (const d of ["to-english", "to-creole"]) assert.ok(quiz.some((q) => q.type === "choice" && q.direction === d));
  });
});

test("typed questions are only for single words", () => {
  eachQuiz((quiz) => {
    for (const q of quiz.filter((x) => x.type === "typed")) {
      assert.ok(!/[\s…]/.test(q.item.creole), q.item.creole);
      if (q.direction === "to-english") assert.ok(L.canTypeEnglish(q.item));
    }
  });
});

test("choices come from the same unit, with exactly one correct", () => {
  eachQuiz((quiz, unit) => {
    for (const { item, options, type } of quiz) {
      if (type !== "choice") continue;
      assert.equal(options.length, 4);
      assert.equal(options.filter((o) => o.id === item.id).length, 1);
      for (const o of options) {
        assert.ok(unit.items.includes(o));
        if (o.id !== item.id) assert.equal(L.clash(o, item), false, `${o.creole} / ${item.creole}`);
      }
    }
  });
});

test("Kouzin and Kouzinn are never choices for each other", () => {
  assert.ok(L.clash(find("Kouzin"), find("Kouzinn")));
});

test("derived translations never appear in a quiz", () => {
  eachQuiz((quiz) => {
    for (const q of quiz) for (const i of [q.item, ...(q.options ?? [])]) assert.equal(i.translation_source, "book");
  });
});

test("80% passes and 79% does not", () => {
  assert.equal(L.isPass(8, 10), true);
  assert.equal(L.isPass(7, 10), false);
  assert.equal(L.isPass(79, 100), false);
  assert.equal(L.isPass(0, 0), false);
});

test("Unit 1 starts unlocked; each pass unlocks only the next unit", () => {
  const open = (progress) => data.units.map((_, i) => L.isUnlocked(data.units, i, progress));
  assert.deepEqual(open({ units: {} }), [true, false, false, false, false, false]);
  assert.deepEqual(open({ units: { "unit-1": { passed: true } } }), [true, true, false, false, false, false]);
  assert.deepEqual(open({ units: { "unit-1": { passed: false, best: 0.7 } } }), [true, false, false, false, false, false]);
});
