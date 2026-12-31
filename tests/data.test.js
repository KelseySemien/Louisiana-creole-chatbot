import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reviewListCsv } from "../scripts/make-review-list.mjs";
import { lessonParts } from "../js/logic.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const data = JSON.parse(read("data/lessons.json"));
const items = data.units.flatMap((u) => u.items);
const guide = data.units[0].sound_guide.entries;

// Printed pages of the book lessons each unit draws on.
const LESSON_PAGES = { 1: [1, 2, 3], 2: [4], 3: [5], 4: [6], 5: [7], 8: [10], 17: [19] };

test("there are six numbered units and 92 items", () => {
  assert.deepEqual(data.units.map((u) => u.number), [1, 2, 3, 4, 5, 6]);
  assert.equal(items.length, 92);
});

test("every item has the required fields", () => {
  for (const item of items) {
    for (const field of ["id", "creole", "english"]) {
      assert.ok(typeof item[field] === "string" && item[field].trim(), `${item.id} ${field}`);
    }
    assert.ok(Array.isArray(item.variants), item.id);
    assert.equal(typeof item.note, "string", item.id);
    assert.ok(["book", "derived"].includes(item.translation_source), item.id);
    assert.equal(item.audio, null, item.id);
    assert.equal(item.speaker_reviewed, false, item.id);
  }
});

test("ids are unique", () => {
  const ids = [...items, ...guide].map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("page numbers fall inside the unit's book lessons", () => {
  for (const unit of data.units) {
    const pages = unit.source_lessons.flatMap((lesson) => LESSON_PAGES[lesson]);
    for (const entry of [...unit.items, ...(unit.sound_guide?.entries ?? [])]) {
      assert.ok(pages.includes(entry.source_page), `${entry.id} page ${entry.source_page}`);
    }
  }
});

test("only the three dialogue sentences have derived English", () => {
  const derived = items.filter((i) => i.translation_source === "derived").map((i) => i.id);
  assert.deepEqual(derived, ["u6-12", "u6-13", "u6-14"]);
});

test("the sound guide has every printed letter, with a comparison", () => {
  assert.equal(guide.length, 34);
  for (const s of guide) assert.ok(s.letter && s.creole && s.english && s.sound, s.id);
});

test("groups and related items exist, and marks in notes are paired", () => {
  for (const unit of data.units) {
    for (const item of unit.items) {
      assert.ok(unit.groups.some((g) => g.id === item.group), item.id);
      for (const id of item.related ?? []) assert.ok(unit.items.some((i) => i.id === id), id);
      assert.equal(item.note.split("*").length % 2, 1, item.id);
      if (item.forms_differ) assert.ok(item.note, `${item.id} needs a note`);
    }
  }
});

test("Creole text is stored as single accented characters", () => {
  for (const i of items) for (const f of [i.creole, ...i.variants]) assert.equal(f, f.normalize("NFC"));
});

test("lessons teach 3-5 words at a time and cover every word once", () => {
  for (const unit of data.units) {
    const parts = lessonParts(unit);
    for (const p of parts) assert.ok(p.items.length >= 3 && p.items.length <= 5, `${unit.id} ${p.group.title}`);
    assert.deepEqual(parts.flatMap((p) => p.items.map((i) => i.id)).sort(), unit.items.map((i) => i.id).sort());
  }
});

test("days and months are separate groups in Unit 4", () => {
  const count = (title) => {
    const group = data.units[3].groups.find((g) => g.title === title);
    return data.units[3].items.filter((i) => i.group === group.id).length;
  };
  assert.equal(count("Days of the week"), 7);
  assert.equal(count("Months of the year"), 12);
});

test("the review sheet matches the lesson data", () => {
  assert.equal(read("data/review-list.csv"), reviewListCsv(data), "run: node scripts/make-review-list.mjs");
});
