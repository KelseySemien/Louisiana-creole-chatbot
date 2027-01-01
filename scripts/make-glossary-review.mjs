// Rebuilds data/glossary-review.csv, the sheet for a fluent speaker, from data/glossary.json.
// Run it after changing the word list:  node scripts/make-glossary-review.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildIndex, partName } from "../js/translate.js";

const COLUMNS = [
  "order", "id", "why it is here", "status in the app", "question for the reviewer",
  "creole", "other forms", "printed in the book", "part of speech", "english",
  "book page", "PDF page", "also on lesson pages",
  "spelling correct?", "meaning correct?", "OK to show?", "correction", "comments",
];
const PDF_PAGE_OFFSET = 4; // the book's page 1 is the PDF's page 5

// Common everyday English words, roughly in order of usefulness. Chosen for this sheet, not taken from the book.
const EVERYDAY = `
i you he she it we they me us my your his their not no yes hello goodbye please thanks good bad what who where when why how
be have do go come want need know see say eat drink like love give take make get put work sleep sit walk run speak listen read write
help think find buy pay open close stop wait live die play learn ask leave bring
one two three four five six seven eight nine ten twenty hundred
and or but if because with without for in on under to from at of near before after here there now then
this that these those all some many more less other every only very too also again always never often maybe
man woman child boy girl person friend family mother father mom dad sister brother son daughter grandmother grandfather
aunt uncle cousin husband wife baby neighbor name
water food bread rice meat fish chicken egg milk coffee sugar salt corn bean potato fruit vegetable soup
house door window table chair bed room kitchen floor road car boat store school church money clothes shirt pants shoes hat dress
head hair face eye ear nose mouth tooth hand arm finger leg foot heart stomach back blood
day night morning afternoon evening today tomorrow yesterday tonight week month year time hour
monday tuesday wednesday thursday friday saturday sunday
january february march april may june july august september october november december
spring summer autumn winter sun moon star sky rain wind snow storm fire tree flower grass river ground
dog cat horse cow pig bird snake mosquito
big small long short old young new hot cold warm wet dry clean dirty happy sad sick tired hungry thirsty angry
pretty ugly easy hard fast slow right left up down inside outside
black white red blue green yellow brown color
doctor medicine pain hurt music dance sing party birthday christmas holiday
`.trim().split(/\s+/);

// Questions about entries that are shown as usual. They are for a speaker to answer, not decisions.
const ETHNIC = "This names or describes a people or a skin color. Is it respectful, and is it used today?";
const MILD = "Is this rude or vulgar? Should the app label it “Strong language”?";
const DISABILITY = "The English is outdated wording for a disability. Is the Creole word respectful?";
export const QUESTIONS = {
  ...Object.fromEntries(["Zindyin; zindyin", "jwif", "klær", "blan", "nwar", "laras", "Françé; françé",
    "Kriyòl/Kréyòl; kriyòl/kréyòl", "Afrikin; afrikin", "Alman; alman", "Mærikin; mærikin", "lèspañol, Lèspañol"].map((p) => [p, ETHNIC])),
  ...Object.fromEntries(["baton-mærde", "enmærdé", "bounda", "gogo", "kaka", "pisé, pipi", "salopri", "fou pa mal",
    "Fou tô kam", "pé tô (la)boush/(la)djœl"].map((p) => [p, MILD])),
  ...Object.fromEntries(["èstropyé", "kabosé"].map((p) => [p, DISABILITY])),
};

export function glossaryReviewCsv({ entries }) {
  const index = buildIndex(entries);
  const everyday = new Set(EVERYDAY.flatMap((word) => (index.get(word) ?? []).map(({ entry }) => entry)));
  const inLessons = (e) => e.section === "lesson" || e.also_in_lessons.length > 0;
  const groups = [
    ["Hidden", (e) => e.hidden_pending_review || e.hidden_meanings],
    ["Labeled", (e) => e.label],
    ["Everyday word", (e) => everyday.has(e)],
    ["In a lesson word list", inLessons],
    ["Rest of the glossary", () => true],
  ];
  const sorted = [];
  const used = new Set();
  for (const [why, belongs] of groups) {
    const pool = why === "Everyday word" ? [...everyday] : entries; // keeps the everyday words in order
    for (const entry of pool) {
      if (used.has(entry) || !belongs(entry)) continue;
      used.add(entry);
      sorted.push([why, entry]);
    }
  }
  const status = (e) => (e.hidden_pending_review ? "Hidden"
    : e.hidden_meanings ? `Shown without the meaning “${e.hidden_meanings.join("”, “")}”`
      : e.label ? `Shown with the label “${e.label}”` : "Shown");
  const question = (e) => (e.review_reason ? `${e.review_reason} Should the app show it?`
    : e.label ? "Is this label right, and should the app show the entry?" : QUESTIONS[e.printed] ?? "");
  const rows = sorted.map(([why, e], i) => [
    i + 1, e.id, why, status(e), question(e), e.creole, e.variants.join(" / "), e.printed,
    partName(e.part_of_speech) ?? "", e.english, e.source_page, e.source_page + PDF_PAGE_OFFSET,
    [...new Set(e.also_in_lessons.map((a) => a.source_page))].join(" / "), "", "", "", "", "",
  ]);
  const cell = (value) => {
    // Excel reads "-la" as a formula, so a word starting with a hyphen gets a space first.
    const text = /^[-=+@]/.test(value) ? ` ${value}` : String(value);
    return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  // The leading BOM tells Excel the file is UTF-8, so accents display correctly.
  return "\uFEFF" + [COLUMNS, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL("../", import.meta.url);
  const data = JSON.parse(readFileSync(new URL("data/glossary.json", root), "utf8"));
  writeFileSync(new URL("data/glossary-review.csv", root), glossaryReviewCsv(data));
  console.log("Wrote data/glossary-review.csv");
}
