// The rules of the app: checking answers, building quizzes, unlocking units.
// Nothing here touches the page, so it can all be tested with Node.

export const PASS_MARK = 0.8;
export const QUIZ_LENGTH = 10;
const TYPED_PER_QUIZ = 3;

// ---------- Comparing text ----------

// Ignore capitals, end punctuation, curly quotes and extra spaces.
export function normalize(text) {
  return String(text)
    .normalize("NFC")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\s.!?,;:…]+$/, "");
}

// Remove accents, so "bonswà" and "bonswa" compare as equal.
export function stripAccents(text) {
  return normalize(text)
    .replace(/æ/g, "ae")
    .replace(/œ/g, "oe")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

// "To eat" and "eat", or "The city" and "city", count as the same meaning.
function normalizeEnglish(text) {
  const plain = normalize(String(text).replace(/\([^)]*\)/g, " "));
  return plain.replace(/^(to|the|an?) (?=\S)/, "");
}

export function creoleForms(item) {
  return [item.creole, ...item.variants];
}

const mainMeanings = (item) => item.english.split(/[,;]/).map(normalizeEnglish);

export function englishMeanings(item) {
  return [...mainMeanings(item), ...(item.english_also ?? []).map(normalizeEnglish)];
}

// ---------- Words where accents decide the meaning ----------

// Every Creole word the app shows, including words inside phrases.
export function allCreoleWords(data) {
  const words = new Set();
  for (const unit of data.units) {
    const shown = [...unit.items.flatMap(creoleForms), ...(unit.sound_guide?.entries ?? []).map((e) => e.creole)];
    for (const form of shown) {
      words.add(normalize(form));
      for (const word of form.split(/\s+/)) if (normalize(word)) words.add(normalize(word));
    }
  }
  return words;
}

// True if dropping the accents from `form` would turn it into a different word.
export function needsExactAccents(form, item, words) {
  const own = new Set(creoleForms(item).map(normalize));
  const plain = stripAccents(form);
  return [...words].some((word) => !own.has(word) && stripAccents(word) === plain);
}

// ---------- Checking typed answers ----------

// Returns { correct, reason, matched }.
// reason: "exact", "accents" (accepted), "accents-required" (not accepted), "wrong"
export function checkCreole(typed, item, words) {
  const answer = normalize(typed);
  if (!answer) return { correct: false, reason: "wrong", matched: null };
  const forms = creoleForms(item);
  const exact = forms.find((form) => normalize(form) === answer);
  if (exact) return { correct: true, reason: "exact", matched: exact };
  const close = forms.find((form) => stripAccents(form) === stripAccents(answer));
  if (!close) return { correct: false, reason: "wrong", matched: null };
  if (needsExactAccents(close, item, words)) return { correct: false, reason: "accents-required", matched: close };
  return { correct: true, reason: "accents", matched: close };
}

export function checkEnglish(typed, item) {
  const meanings = englishMeanings(item);
  const whole = normalizeEnglish(typed);
  const parts = whole.split(/\s*[,;/]\s*|\s+or\s+/).map(normalizeEnglish).filter(Boolean);
  const correct = meanings.includes(whole) || (parts.length > 0 && parts.every((part) => meanings.includes(part)));
  return { correct, reason: correct ? "exact" : "wrong", matched: null };
}

// ---------- Building a quiz ----------

const isSingleWord = (text) => !/[\s…]/.test(text.trim());

// Only single words are typed. Phrases, sentences and "…" are multiple choice.
export const canTypeCreole = (item) => creoleForms(item).every(isSingleWord);
export const canTypeEnglish = (item) => canTypeCreole(item) && mainMeanings(item).every(isSingleWord);

export const quizItems = (unit) => unit.items.filter((item) => item.translation_source === "book");

// Two items clash if an answer to one could also be right for the other.
export function clash(a, b) {
  const shares = (x, y) => x.some((value) => y.includes(value));
  return a.id === b.id
    || (a.related ?? []).includes(b.id)
    || (b.related ?? []).includes(a.id)
    || shares(creoleForms(a).map(stripAccents), creoleForms(b).map(stripAccents))
    || shares(englishMeanings(a), englishMeanings(b));
}

export function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Three wrong choices from the same unit. Prefers the same topic, and phrases
// with phrases, so the right answer doesn't stand out.
export function wrongChoices(item, unit, random = Math.random) {
  const likeness = (other) =>
    (other.group === item.group ? 1 : 0) + (canTypeCreole(other) === canTypeCreole(item) ? 2 : 0);
  const chosen = [];
  const pool = shuffle(quizItems(unit), random).sort((a, b) => likeness(b) - likeness(a));
  for (const other of pool) {
    if (chosen.length === 3) break;
    if (!clash(item, other) && !chosen.some((c) => clash(c, other))) chosen.push(other);
  }
  return chosen;
}

// direction: "to-english" (Creole shown) or "to-creole" (English shown)
export function buildQuiz(unit, random = Math.random) {
  const pool = shuffle(quizItems(unit), random);
  const typed = pool.filter(canTypeCreole).slice(0, TYPED_PER_QUIZ);
  const choice = pool.filter((item) => !typed.includes(item)).slice(0, QUIZ_LENGTH - typed.length);
  const questions = [
    ...typed.map((item, i) => ({
      type: "typed",
      direction: i % 2 === 1 && canTypeEnglish(item) ? "to-english" : "to-creole",
      item,
    })),
    ...choice.map((item, i) => ({
      type: "choice",
      direction: i % 2 === 0 ? "to-english" : "to-creole",
      item,
      options: shuffle([item, ...wrongChoices(item, unit, random)], random),
    })),
  ];
  return shuffle(questions, random);
}

// ---------- Teaching order ----------

// Splits each topic into parts of 3-5 words.
export function lessonParts(unit) {
  return unit.groups.flatMap((group) => {
    const items = unit.items.filter((item) => item.group === group.id);
    const count = Math.ceil(items.length / 5);
    return Array.from({ length: count }, (_, i) => ({
      group,
      number: i + 1,
      count,
      items: items.slice(Math.round((i * items.length) / count), Math.round(((i + 1) * items.length) / count)),
    }));
  });
}

// ---------- Unlocking ----------

export const isPass = (score, total) => total > 0 && score / total >= PASS_MARK;

export function isUnlocked(units, index, progress) {
  return index === 0 || progress.units[units[index - 1].id]?.passed === true;
}
