// The rules of the Translate page: looking English up in the book's glossary.
// Nothing here touches the page, so it can all be tested with Node.
//
// A search matches a whole meaning or nothing. "cats" never matches a phrase
// just because that phrase has the word "cats" in it.

export const MAX_LENGTH = 200;

// ---------- Comparing text ----------

const CONTRACTIONS = [
  [/\bcan't\b|\bcannot\b|\bcant\b/g, "can not"],
  [/\bwon't\b/g, "will not"],
  [/n't\b/g, " not"],
  [/\b(do|does|did|is|are|was|were|have|has)nt\b/g, "$1 not"],
  [/\bi'?m\b/g, "i am"],
  [/'re\b/g, " are"],
  [/'ll\b/g, " will"],
  [/'ve\b/g, " have"],
  [/\b(what|how|who|where|when|it|that|there|here|he|she)'s\b/g, "$1 is"],
  [/\b(what|how|where)s\b/g, "$1 is"],
];

// Ignore capitals, punctuation and extra spaces. "I'm" and "I am" are the same.
// No word is ever dropped, so "not" always stays.
export function simplify(text) {
  let plain = String(text).normalize("NFC").toLowerCase().replace(/[‘’`]/g, "'");
  for (const [short, long] of CONTRACTIONS) plain = plain.replace(short, long);
  return plain
    .replace(/(^|[^\p{L}\d])'+|'+(?=[^\p{L}\d]|$)/gu, "$1 ") // quote marks, but not apostrophes
    .replace(/[^\p{L}\p{M}\d'-]+/gu, " ")
    .replace(/(^|\s)-+|-+(?=\s|$)/g, "$1 ")
    .replace(/\s+/g, " ")
    .trim();
}

// "To eat" and "eat", or "the city" and "city", find the same entry.
const withoutArticle = (text) => text.replace(/^(to|the|an?) (?=\S)/, "");
// "mother-in-law" and "mother in law" find the same entry.
const keyOf = (text) => withoutArticle(simplify(text).replaceAll("-", " "));

// Every way of typing one meaning. "right (direction)" can be typed with or without
// the bracket; "there was/were" can be typed with either word.
export function keysFor(meaning) {
  const keys = new Set();
  for (const text of [meaning.replace(/\([^)]*\)/g, " "), meaning.replace(/[()]/g, "")]) {
    for (const side of text.split("/")) if (text.includes("/")) keys.add(keyOf(side));
    let choices = [""];
    for (const word of text.split(/\s+/)) {
      choices = word.split("/").flatMap((option) => choices.map((start) => `${start} ${option}`));
    }
    for (const choice of choices) keys.add(keyOf(choice));
  }
  keys.delete("");
  return [...keys];
}

export function buildIndex(entries) {
  const index = new Map();
  for (const entry of entries) {
    for (const key of new Set([...entry.meanings, entry.english].flatMap(keysFor))) {
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(entry);
    }
  }
  return index;
}

// ---------- Questions such as "How do you say dog?" ----------

const LANGUAGE = "(?:louisiana creole|kouri[ -]vini|creole|kreyol)";
const QUESTIONS = [
  `(?:how (?:do|would|can|could|should) (?:you|i|we|one|they)|how to) (?:say|write|translate) (.+?)(?: (?:in|into|to) ${LANGUAGE})?`,
  `(?:what is|tell me|give me) (?:the )?(?:${LANGUAGE} )?(?:word|phrase|term|translation) (?:for|of) (.+?)(?: in ${LANGUAGE})?`,
  `(?:what is|say|translate) (.+?) (?:in|into|to) ${LANGUAGE}`,
  `translate (.+)`,
  `(.+) in ${LANGUAGE}`,
].map((pattern) => new RegExp(`^(?:(?:please|can you tell me|could you tell me) )?${pattern}(?: please)?$`));

// The words being asked about, or null if this isn't that kind of question.
export function askedFor(text) {
  const plain = simplify(text);
  for (const question of QUESTIONS) {
    const found = plain.match(question);
    if (found) return found[1].replace(/^the words? /, "");
  }
  return null;
}

// ---------- Searching ----------

// Returns { kind, term, entries, words, missing }.
// kind: "empty", "phrase", "word", "separate-words" or "none"
export function search(text, index) {
  const result = { kind: "empty", term: "", entries: [], words: [], missing: [] };
  const whole = simplify(text);
  if (!whole) return result;

  const asked = askedFor(text);
  const terms = asked ? [whole, asked] : [whole];

  // 1. The whole phrase, then 2. a single word.
  for (const term of terms) {
    const key = keyOf(term);
    if (index.has(key)) return { ...result, kind: key.includes(" ") ? "phrase" : "word", term, entries: index.get(key) };
  }

  // 3. One word at a time. Every word is either shown or listed as missing.
  const term = terms.at(-1);
  const typed = [...new Set(term.split(" "))];
  const words = typed.flatMap((word) => (index.has(keyOf(word)) ? [{ word, entries: index.get(keyOf(word)) }] : []));
  const missing = typed.filter((word) => !index.has(keyOf(word)));
  return { ...result, kind: words.length ? "separate-words" : "none", term, words, missing };
}

// ---------- Plain names for the book's part-of-speech labels ----------

const PARTS = {
  n: "noun", v: "verb", adj: "adjective", adv: "adverb", pro: "pronoun", prep: "preposition",
  conj: "conjunction", det: "determiner", interj: "exclamation", aux: "helping verb",
  phr: "phrase", exp: "expression", onom: "sound word",
};

export function partName(label) {
  if (!label) return null;
  return label.split(/,\s*|\//)
    .map((part) => PARTS[part] ?? (part.endsWith("phr") ? `${PARTS[part.slice(0, -3)]} phrase` : part))
    .join(", ");
}
