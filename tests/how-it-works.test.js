import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COPIED_ENGLISH, EXACT_MATCHES, SCORES, howItWorks, percent } from "../js/how-it-works.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// A stand-in for the page's own element helper, so the page can be read without a browser.
const nodes = [];
const h = (tag, attributes = {}, ...children) => {
  const node = { tag, attributes, children: children.flat(Infinity).filter((child) => child != null && child !== false) };
  nodes.push(node);
  return node;
};
const textOf = (node) => (typeof node === "object" ? node.children.map(textOf).join(" ") : node);
const page = howItWorks(h, (text) => h("span", { lang: "lou" }, text));
const text = page.map(textOf).join("\n").replace(/ +/g, " ");

test("the page has every section, in order", () => {
  assert.deepEqual(page.filter((n) => n.tag === "h2").map(textOf), [
    "The problem", "What I built", "Testing AI translation", "What I found", "My decision", "Limits", "About the developer",
  ]);
});

test("the published numbers are the ones in the test report", () => {
  assert.deepEqual(SCORES, [["kreyol-mt", "42.5", "1.0"], ["kreyol-mt-pubtrain", "42.3", "1.2"]]);
  assert.deepEqual(COPIED_ENGLISH, ["17.1", "0.7"]);
  assert.deepEqual(EXACT_MATCHES.map(({ pairs, results }) => [pairs, ...results.flat()]),
    [[139, "kreyol-mt", 68, "kreyol-mt-pubtrain", 2], [332, "kreyol-mt", 2, "kreyol-mt-pubtrain", 1]]);
  assert.equal(EXACT_MATCHES[0].pairs + EXACT_MATCHES[1].pairs, 471);
});

test("the chart gives every count and percentage as text, and the bars match", () => {
  for (const [count, pairs, shown] of [[68, 139, "48.9%"], [2, 139, "1.4%"], [2, 332, "0.6%"], [1, 332, "0.3%"]]) {
    assert.equal(percent(count, pairs), shown);
    assert.ok(text.includes(`${count} of ${pairs} ${shown}`), shown);
    assert.ok(nodes.some((n) => n.attributes.style === `width: ${shown}`), shown);
  }
});

test("the page doesn't claim more than the evidence shows", () => {
  assert.match(text, /suggest kreyol-mt had seen many of these test answers/);
  assert.match(text, /They don't prove it/);
  assert.match(text, /doesn't mean 42% of the translations were correct/);
  assert.match(text, /No fluent speaker has reviewed the test sentences or the app/);
});

test("the word counts match the data", () => {
  const lessons = JSON.parse(read("data/lessons.json")).units.flatMap((u) => u.items).length;
  const { entries } = JSON.parse(read("data/glossary.json"));
  assert.ok(text.includes(`${lessons} chosen words and phrases`));
  assert.ok(text.includes(`${entries.length.toLocaleString("en-US")} word list entries`));
});

test("the page credits the paper, says how AI tools were used, and links to the developer", () => {
  assert.ok(text.includes("I'm Kelsey Semien. I designed and directed this project and made the final decisions. " +
    "AI coding tools wrote the code and ran the tests under my direction."));
  const links = nodes.filter((n) => n.tag === "a").map((n) => n.attributes.href);
  for (const href of ["https://aclanthology.org/2025.wmt-1.28.pdf", "https://github.com/KelseySemien",
    "https://www.linkedin.com/in/kelsey-semien-08153470/"]) assert.ok(links.includes(href), href);
});

test("the book's title is the only Creole, and nothing private is on the page", () => {
  assert.deepEqual(nodes.filter((n) => n.attributes.lang === "lou").map(textOf), ["Ti Liv Kréyòl"]);
  assert.doesNotMatch(read("js/how-it-works.js"), /\b[A-Z]:[\\/]|Users|private\/|fortier-|apics-\d|phase-1/);
});

test("the menu and the README link to the page", () => {
  assert.ok(read("index.html").includes('href="#/how-it-works"'));
  assert.ok(read("README.md").includes("https://kelseysemien.github.io/Louisiana-creole-chatbot/#/how-it-works"));
});
