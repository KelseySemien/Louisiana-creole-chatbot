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
  [/\bain't\b/g, "is not"],
  [/n't\b/g, " not"],
  [/\b(do|does|did|is|are|was|were|have|has|had|could|would|should)nt\b/g, "$1 not"],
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
    const sides = text.split("/").map(keyOf);
    const allSingle = sides.every((side) => !side.includes(" "));
    // In "What job do you have/do?" the second side is only "do", which isn't a meaning by itself.
    if (sides.length > 1) for (const side of sides) if (allSingle || side.includes(" ")) keys.add(side);
    let choices = [""];
    for (const word of text.split(/\s+/)) {
      choices = word.split("/").flatMap((option) => choices.map((start) => `${start} ${option}`));
    }
    for (const choice of choices) keys.add(keyOf(choice));
  }
  keys.delete("");
  return [...keys];
}

// The index maps each key to a list of { entry, hidden, verb }.
// verb: this meaning answers a search that starts with "to", such as "to eat".
export function buildIndex(entries) {
  const index = new Map();
  const add = (key, entry, hidden, text = "") => {
    const verb = /^to \S/i.test(text) || /^(v|vphr)$/.test(entry.part_of_speech);
    if (!index.has(key)) index.set(key, []);
    const found = index.get(key).find((other) => other.entry === entry);
    if (found) found.verb ||= verb;
    else index.get(key).push({ entry, hidden, verb });
  };
  for (const entry of entries) {
    const held = entry.hidden_meanings ?? [];
    for (const meaning of entry.meanings) {
      const hidden = entry.hidden_pending_review === true || held.includes(meaning);
      for (const key of keysFor(meaning)) add(key, entry, hidden, meaning);
    }
    if (!held.length) for (const key of keysFor(entry.english)) add(key, entry, entry.hidden_pending_review === true, entry.english);
  }
  // The book calls "pa" a "negative marker", which nobody would type. These are only
  // ways to search for it. They are not in the book and are not shown as its meaning.
  const marker = entries.find(isNegativeMarker);
  if (marker) for (const key of ["not", "do not", "does not"]) if (!index.has(key)) add(key, marker, false);
  return index;
}

export const isNegativeMarker = (entry) => entry.printed === "pa" && entry.english === "negative marker";

// The book's English, without any meaning that is waiting for review.
export function shownEnglish(entry) {
  if (!entry.hidden_meanings) return entry.english;
  return entry.meanings.filter((meaning) => !entry.hidden_meanings.includes(meaning)).join(", ");
}

// If one of these isn't found, the other words can suggest the opposite meaning.
export const NEGATIVES = new Set(["no", "not", "do not", "does not", "never", "none", "nobody", "nothing", "nowhere", "neither", "nor", "without"]);

// ---------- Other English ways to search ----------

// Everyday English that means the same as English the book uses. These are only ways to
// search. The page says "Showing results for", then shows the entry as the book prints it.
export const SEARCH_TERMS = {
  "thank you very much": "thanks", "thank you": "thanks", thank: "thanks",
  hi: "hello", bye: "goodbye", kid: "child",
  am: "to be", is: "to be", are: "to be",
};

// Grammar words that the page doesn't explain.
const GRAMMAR_WORDS = new Set(["the"]);

// Searches are compared in lowercase, but "I" is always a capital in English.
export const shownTerm = (term) => term.replace(/(^| )i(?= |$)/g, "$1I");

// ---------- Simple English singulars ----------

// "ours" isn't more than one "our", and "news" isn't more than one "new".
const NOT_PLURALS = new Set(["news", "hers", "ours", "yours", "theirs", "goods", "means", "always", "perhaps", "besides"]);
const IRREGULAR_PLURALS = {
  children: "child", men: "man", women: "woman", people: "person", feet: "foot", teeth: "tooth", mice: "mouse", geese: "goose",
  leaves: "leaf", knives: "knife", lives: "life", wives: "wife", wolves: "wolf", halves: "half", calves: "calf", shelves: "shelf", loaves: "loaf", thieves: "thief", hooves: "hoof",
};

// Possible singulars of the last word, best first: "babies" -> baby. It doesn't correct spelling.
export function singulars(text) {
  const [, start, word] = text.match(/^(.*?)([^ -]*)$/);
  const found = Object.hasOwn(IRREGULAR_PLURALS, word) ? [start + IRREGULAR_PLURALS[word]] : [];
  if (word.length < 4 || !/[^sui']s$/.test(word) || NOT_PLURALS.has(word)) return found;
  if (word.endsWith("ies")) found.push(`${start}${word.slice(0, -3)}y`);
  found.push(start + word.slice(0, -1));
  if (/(s|x|z|ch|sh|o)es$/.test(word)) found.push(start + word.slice(0, -2));
  return found;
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

// Looks up one term. Returns null, or { entries, shownFor, held }.
// held: the book has it, but it's waiting for a fluent speaker's review.
function lookUp(term, index) {
  let found = index.get(keyOf(term)) ?? [];
  if (/^to \S/.test(term)) found = found.filter(({ verb }) => verb); // "to fish" isn't the animal
  if (!found.length) return null;
  const entries = found.filter(({ hidden }) => !hidden).map(({ entry }) => entry);
  entries.sort((a, b) => isRare(a) - isRare(b)); // otherwise they stay in the book's order
  return { entries, shownFor: null, held: entries.length === 0 };
}

// The book says so in a note, such as "I (1ps subj pronoun; rare, ...)".
const isRare = (entry) => /\([^)]*\brare\b[^)]*\)/.test(entry.english);

function lookUpOther(term, index) {
  const other = Object.hasOwn(SEARCH_TERMS, term) ? SEARCH_TERMS[term] : null;
  const found = other && lookUp(other, index);
  return found ? { ...found, shownFor: other } : null;
}

function lookUpSingular(term, index) {
  for (const singular of singulars(term)) {
    const found = lookUp(singular, index);
    if (found) return { ...found, shownFor: singular };
    const other = lookUpOther(singular, index); // "kids" -> kid -> child
    if (other) return other;
  }
  return null;
}

const METHODS = [lookUp, lookUpOther, lookUpSingular]; // the exact word always comes first

// These stay together. "Do" adds no meaning in "do not".
const TOGETHER = ["do not", "does not", ...Object.keys(SEARCH_TERMS).filter((term) => term.includes(" "))]
  .map((term) => term.split(" ")).sort((a, b) => b.length - a.length);

// Splits text into words, keeping "do not", "thank you" and "to eat" in one piece.
function separateWords(text, index) {
  const words = text.split(" ");
  const pieces = new Set();
  while (words.length) {
    const together = TOGETHER.find((term) => term.every((word, i) => word === words[i]));
    const verb = words[0] === "to" && words.length > 1 && lookUp(`to ${words[1]}`, index);
    pieces.add(words.splice(0, together?.length ?? (verb ? 2 : 1)).join(" "));
  }
  return [...pieces];
}

// Returns { kind, term, shownFor, entries, words, missing, held, grammar }.
// kind: "empty", "phrase", "word", "held", "grammar", "separate-words" or "none"
// shownFor: the other English that was used, if the exact word wasn't found
export function search(text, index) {
  const result = { kind: "empty", term: "", shownFor: null, entries: [], words: [], missing: [], held: [], grammar: [] };
  const whole = simplify(text);
  if (!whole) return result;

  const asked = askedFor(text);
  const terms = asked ? [whole, asked] : [whole];

  // 1. The whole phrase, then 2. a single word. Exact words come before other ways to search.
  for (const method of METHODS) {
    for (const term of terms) {
      const found = method(term, index);
      if (!found) continue;
      if (found.held) return { ...result, kind: "held", term, shownFor: found.shownFor, held: [term] };
      return { ...result, kind: keyOf(term).includes(" ") ? "phrase" : "word", term, shownFor: found.shownFor, entries: found.entries };
    }
  }

  // 3. One word at a time. Every word is shown, or listed as missing, held for review or a grammar word.
  const term = terms.at(-1);
  const words = [], missing = [], held = [], grammar = [];
  for (const word of separateWords(term, index)) {
    if (GRAMMAR_WORDS.has(word)) {
      grammar.push(word);
      continue;
    }
    const found = METHODS.reduce((done, method) => done ?? method(word, index), null);
    if (!found) missing.push(word);
    else if (found.held) held.push(word);
    else words.push({ word, shownFor: found.shownFor, entries: found.entries });
  }
  const kind = words.length || held.length ? "separate-words" : missing.length ? "none" : "grammar";
  return { ...result, kind, term, words, missing, held, grammar };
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
