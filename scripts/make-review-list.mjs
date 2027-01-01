// Rebuilds data/review-list.csv from data/lessons.json.
// Run it after changing the word list:  node scripts/make-review-list.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const COLUMNS = [
  "id", "section", "group", "creole", "variants", "english", "other meanings",
  "translation source", "letter", "sound comparison", "note", "source note",
  "book page", "PDF page", "correct?", "comments",
];
const PDF_PAGE_OFFSET = 4; // the book's page 1 is the PDF's page 5

export function reviewListCsv(data) {
  const rows = [COLUMNS];
  for (const unit of data.units) {
    const section = `${unit.number}. ${unit.title}`;
    for (const s of unit.sound_guide?.entries ?? []) {
      rows.push([s.id, section, `Sound guide (${s.kind}s)`, s.creole, "", s.english, "",
        s.translation_source, s.letter, s.sound, "", "",
        s.source_page, s.source_page + PDF_PAGE_OFFSET, "", ""]);
    }
    for (const i of unit.items) {
      const group = unit.groups.find((g) => g.id === i.group).title;
      rows.push([i.id, section, group, i.creole, i.variants.join(" / "), i.english,
        (i.english_also ?? []).join(" / "), i.translation_source, "", "",
        i.note.replaceAll("*", ""), i.source_note,
        i.source_page, i.source_page + PDF_PAGE_OFFSET, "", ""]);
    }
  }
  const cell = (v) => (/[",\n]/.test(v) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
  // The leading BOM tells Excel the file is UTF-8, so accents display correctly.
  return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL("../", import.meta.url);
  const data = JSON.parse(readFileSync(new URL("data/lessons.json", root), "utf8"));
  writeFileSync(new URL("data/review-list.csv", root), reviewListCsv(data));
  console.log("Wrote data/review-list.csv");
}
