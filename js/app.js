// Draws the screens. The rules live in logic.js; saving lives in progress.js.
import * as logic from "./logic.js";
import { createProgress } from "./progress.js";
import * as translate from "./translate.js";
import { howItWorks } from "./how-it-works.js";

const main = document.getElementById("main");
const live = document.getElementById("live");
const progress = createProgress(() => window.localStorage);

let data;
let creoleWords;
let specialLetters;

// ---------- Small helpers ----------

// h("p", { class: "soft" }, "text", otherElement) makes an element.
function h(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name.startsWith("on")) element.addEventListener(name.slice(2), value);
    else if (value === true) element.setAttribute(name, "");
    else if (value !== false && value != null) element.setAttribute(name, value);
  }
  element.append(...children.flat().filter((child) => child != null && child !== false));
  return element;
}

// Creole text is marked as such so screen readers and browsers know the language.
const creole = (text, tag = "span", attributes = {}) => h(tag, { lang: "lou", ...attributes }, text);

// In notes, *asterisks* mark Creole words.
const noteText = (note) => note.split("*").map((part, i) => (i % 2 ? creole(part) : part));

const formList = (forms) => forms.flatMap((form, i) => (i ? [", ", creole(form)] : [creole(form)]));

const link = (href, text, primary = false) => h("a", { class: primary ? "button main" : "button", href }, text);
const button = (text, onclick, primary = false) =>
  h("button", { type: "button", class: primary ? "button main" : "button", onclick }, text);

const reviewTag = () => h("p", {}, h("span", { class: "tag" }, "Translation awaiting review"));

const unitUrl = (unit, page = "") => `#/unit/${unit.number}${page && `/${page}`}`;

function announce(text) {
  live.textContent = "";
  setTimeout(() => { live.textContent = text; }, 50);
}

// Replaces the screen and moves focus to its heading, so keyboard and
// screen-reader users land in the right place.
function show(title, ...content) {
  const heading = h("h1", { tabindex: "-1" }, title);
  main.replaceChildren(heading, ...content.flat().filter(Boolean));
  document.title = title === "Learn Kouri-Vini" ? title : `${title} | Learn Kouri-Vini`;
  window.scrollTo(0, 0);
  heading.focus({ preventScroll: true });
}

// ---------- Home ----------

function unitCard(unit, index) {
  const saved = progress.unit(unit.id);
  const title = `Unit ${unit.number}: ${unit.title}`;
  if (!logic.isUnlocked(data.units, index, progress.state)) {
    return h("li", { class: "card unit locked" },
      h("h2", {}, title),
      h("p", { class: "soft" }, `Locked. Score 80% or more on the Unit ${unit.number - 1} quiz to open it.`));
  }
  const parts = logic.lessonParts(unit).length;
  const known = saved.known.length;
  const quiz = saved.best === null ? "Quiz not taken yet" : `Best quiz score ${Math.round(saved.best * 100)}%${saved.passed ? ", passed" : ""}`;
  return h("li", { class: "card unit" },
    h("h2", {}, h("a", { href: unitUrl(unit) }, title)),
    h("progress", { max: unit.items.length, value: known, "aria-label": `Words you know in Unit ${unit.number}` }),
    h("p", { class: "small" },
      `${known} of ${unit.items.length} cards known. ${saved.partsDone.length} of ${parts} lesson parts done. ${quiz}.`));
}

function home() {
  show("Learn Kouri-Vini",
    h("p", {}, "Learn your first words of Louisiana Creole, also called Kouri-Vini, a few at a time."),
    !progress.isSaved && h("p", { class: "card" }, "Your browser isn't letting this app save. You can still use everything, but your progress will be lost when you close or reload the page."),
    h("ol", { class: "cards" }, data.units.map(unitCard)),
    button("Reset my progress", confirmReset));
}

function confirmReset() {
  const dialog = h("dialog", { "aria-labelledby": "reset-title" },
    h("h2", { id: "reset-title" }, "Reset your progress?"),
    h("p", {}, "This clears your known cards and quiz scores, and locks Units 2 to 6 again. You can't undo it."),
    h("div", { class: "row" },
      button("Keep my progress", () => dialog.close(), true),
      button("Reset everything", () => {
        progress.reset();
        dialog.close();
        home();
        announce("Your progress has been reset.");
      })));
  dialog.addEventListener("close", () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}

// ---------- Unit menu ----------

function unitMenu(unit) {
  const saved = progress.unit(unit.id);
  show(`Unit ${unit.number}: ${unit.title}`,
    h("p", {}, "Start with the lesson, practice with the flashcards, then take the quiz."),
    h("ol", { class: "cards" },
      h("li", { class: "card" }, h("h2", {}, h("a", { href: unitUrl(unit, "lesson") }, "Lesson")),
        h("p", {}, `Meet ${unit.items.length} words and phrases, a few at a time.`)),
      h("li", { class: "card" }, h("h2", {}, h("a", { href: unitUrl(unit, "cards") }, "Flashcards")),
        h("p", {}, `You know ${saved.known.length} of ${unit.items.length}.`)),
      h("li", { class: "card" }, h("h2", {}, h("a", { href: unitUrl(unit, "quiz") }, "Quiz")),
        h("p", {}, `${logic.QUIZ_LENGTH} questions. Get 80% or more to pass.`,
          saved.best === null ? "" : ` Your best score is ${Math.round(saved.best * 100)}%.`))),
    h("p", {}, h("a", { href: "#/" }, "All units")));
}

// ---------- Lesson ----------

function wordCard(item) {
  return h("li", { class: "card word" },
    creole(item.creole, "h2", { class: "word-creole" }),
    h("p", { class: "word-english" }, item.english),
    item.translation_source === "derived" && reviewTag(),
    item.variants.length > 0 && h("p", {}, item.variants.length > 1 ? "Other forms: " : "Other form: ", ...formList(item.variants)),
    item.note && h("p", {}, ...noteText(item.note)),
    h("p", { class: "soft small" }, `Book page ${item.source_page}`));
}

function soundTable(caption, entries) {
  return h("table", { class: "sounds" },
    h("caption", {}, caption),
    h("thead", {}, h("tr", {}, ["Letter", "Example", "Sound"].map((t) => h("th", { scope: "col" }, t)))),
    h("tbody", {}, entries.map((s) => h("tr", {},
      h("th", { scope: "row", lang: "lou" }, s.letter),
      h("td", {}, creole(s.creole, "strong"), h("br"), s.english),
      h("td", {}, s.sound, h("br"), h("span", { class: "soft small" }, `Page ${s.source_page}`))))));
}

function soundGuide(guide) {
  return [
    h("p", {}, guide.intro),
    h("p", {}, "A vowel is a sound like the ones in “see” or “go”. A consonant is a sound like b, m or t. Some comparisons use French or Spanish words, because that is how the book explains them."),
    soundTable("Vowels", guide.entries.filter((s) => s.kind === "vowel")),
    soundTable("Consonants", guide.entries.filter((s) => s.kind === "consonant")),
  ];
}

function lesson(unit) {
  const parts = logic.lessonParts(unit);
  const steps = [...(unit.sound_guide ? [{ guide: unit.sound_guide }] : []), ...parts];

  function step(index) {
    const { guide, group, number, count, items } = steps[index];
    const isLast = index === steps.length - 1;
    const done = () => {
      const partIndex = parts.indexOf(steps[index]);
      if (partIndex >= 0) {
        const { partsDone } = progress.unit(unit.id);
        progress.update(unit.id, { partsDone: [...new Set([...partsDone, partIndex])] });
      }
    };
    const title = guide ? guide.title : group.title + (count > 1 ? ` (${number} of ${count})` : "");
    show(title,
      h("p", { class: "soft" }, `Unit ${unit.number} lesson, step ${index + 1} of ${steps.length}`),
      ...(guide ? soundGuide(guide) : [h("p", {}, group.intro), h("ul", { class: "cards" }, items.map(wordCard))]),
      h("div", { class: "row" },
        index > 0 && button("Back", () => step(index - 1)),
        button(isLast ? "Finish lesson" : "Next", () => { done(); isLast ? finished() : step(index + 1); }, true)),
      h("p", {}, h("a", { href: unitUrl(unit) }, `Back to Unit ${unit.number}`)));
  }

  function finished() {
    show("Lesson finished",
      h("p", {}, "Practice these words with the flashcards before you try the quiz."),
      h("div", { class: "row" }, link(unitUrl(unit, "cards"), "Flashcards", true), link(unitUrl(unit, "quiz"), "Quiz")),
      h("p", {}, h("a", { href: unitUrl(unit) }, `Back to Unit ${unit.number}`)));
  }

  step(0);
}

// ---------- Flashcards ----------

let creoleFirst = true;

function flashcards(unit) {
  let queue = logic.shuffle(unit.items);
  let flipped = false;
  const area = h("div");

  const side = (name) => h("label", { class: "radio" },
    h("input", {
      type: "radio", name: "side", checked: creoleFirst === (name === "Creole"),
      onchange: () => { creoleFirst = name === "Creole"; flipped = false; draw(false); },
    }), name);

  function face(item, isCreole) {
    return isCreole ? creole(item.creole, "p", { class: "face" }) : h("p", { class: "face" }, item.english);
  }

  function draw(moveFocus = true) {
    const item = queue[0];
    if (!item) return finished();
    const card = flipped
      ? h("div", { class: "flash", tabindex: "-1", role: "group", "aria-label": "Answer" },
          face(item, creoleFirst), face(item, !creoleFirst),
          item.translation_source === "derived" && reviewTag(),
          item.variants.length > 0 && h("p", {}, "Also: ", ...formList(item.variants)),
          item.note && h("p", { class: "small" }, ...noteText(item.note)))
      : h("button", { type: "button", class: "flash button", onclick: () => { flipped = true; draw(); } },
          creoleFirst ? creole(item.creole, "span", { class: "face" }) : h("span", { class: "face" }, item.english),
          h("span", { class: "soft small" }, "Show the answer"));
    area.replaceChildren(
      h("p", { class: "soft" }, `${queue.length} ${queue.length === 1 ? "card" : "cards"} left`),
      card,
      ...(flipped ? [h("div", { class: "row" },
        button("Still learning", () => answer(false)),
        button("Know it", () => answer(true), true))] : []));
    if (moveFocus) card.focus();
  }

  function answer(knowsIt) {
    const item = queue.shift();
    const known = new Set(progress.unit(unit.id).known);
    if (knowsIt) known.add(item.id);
    else {
      known.delete(item.id);
      queue.push(item); // comes back after the other cards
    }
    progress.update(unit.id, { known: [...known] });
    flipped = false;
    draw();
  }

  function finished() {
    show("All cards done",
      h("p", {}, `You marked all ${unit.items.length} cards as known.`),
      h("div", { class: "row" }, link(unitUrl(unit, "quiz"), "Take the quiz", true), button("Go through them again", () => flashcards(unit))),
      h("p", {}, h("a", { href: unitUrl(unit) }, `Back to Unit ${unit.number}`)));
  }

  show(`Unit ${unit.number} flashcards`,
    h("fieldset", {}, h("legend", {}, "Show first"), side("Creole"), side("English")),
    area,
    h("p", {}, h("a", { href: unitUrl(unit) }, `Back to Unit ${unit.number}`)));
  draw(false);
}

// ---------- Quiz ----------

function quiz(unit) {
  const questions = logic.buildQuiz(unit);
  const missed = [];
  let score = 0;

  function ask(index) {
    const question = questions[index];
    const { item, type } = question;
    const toEnglish = question.direction === "to-english";
    const after = h("div");

    function answered(result) {
      if (result.correct) score++;
      else missed.push(item);
      const isLast = index === questions.length - 1;
      const next = h("button", { type: "button", class: "button main", "aria-describedby": "feedback", onclick: () => (isLast ? results() : ask(index + 1)) },
        isLast ? "See your results" : "Next question");
      after.replaceChildren(feedback(question, result), next);
      next.focus();
    }

    show(`Question ${index + 1} of ${questions.length}`,
      h("p", { id: "question" }, toEnglish ? "What does this mean in English?" : "How do you say this in Creole?"),
      toEnglish ? creole(item.creole, "p", { class: "prompt", id: "prompt" }) : h("p", { class: "prompt", id: "prompt" }, item.english),
      type === "choice" ? choices(question, answered) : typedAnswer(question, answered),
      after,
      h("p", { class: "soft small" }, h("a", { href: unitUrl(unit) }, "Leave the quiz")));
  }

  function results() {
    const total = questions.length;
    const passed = logic.isPass(score, total);
    const saved = progress.unit(unit.id);
    progress.update(unit.id, { best: Math.max(saved.best ?? 0, score / total), passed: saved.passed || passed });
    const next = data.units[data.units.indexOf(unit) + 1];
    const opened = !passed ? "You need 80% to pass. Look over the words below and try again."
      : next ? `You passed. Unit ${next.number} is open.` : "You passed the last unit.";
    show(`You got ${score} of ${total}`,
      h("p", {}, opened),
      missed.length > 0 && h("h2", {}, "Words to look at again"),
      missed.length > 0 && h("ul", { class: "cards" }, missed.map((item) => h("li", { class: "card" },
        creole(item.creole, "strong"), `: ${item.english}`))),
      h("div", { class: "row" },
        passed && next && link(unitUrl(next), `Go to Unit ${next.number}`, true),
        button("Try the quiz again", () => quiz(unit), !(passed && next)),
        link(unitUrl(unit), `Back to Unit ${unit.number}`)));
  }

  ask(0);
}

function choices({ item, options, direction }, answered) {
  let done = false;
  const buttons = options.map((option) => h("button", {
    type: "button", class: "option", lang: direction === "to-creole" ? "lou" : null,
    onclick: () => {
      if (done) return;
      done = true;
      buttons.forEach((b, i) => {
        b.setAttribute("aria-disabled", "true");
        if (options[i] === item) mark(b, "right", "Right answer");
        else if (options[i] === option) mark(b, "wrong", "Your answer");
      });
      answered({ correct: option === item, reason: option === item ? "exact" : "wrong", matched: null });
    },
  }, direction === "to-creole" ? option.creole : option.english));
  const mark = (b, style, text) => {
    b.classList.add(style);
    b.append(" ", h("strong", { lang: "en" }, text));
  };
  return h("div", { class: "options", role: "group", "aria-labelledby": "question prompt" }, buttons);
}

function typedAnswer({ item, direction }, answered) {
  const toCreole = direction === "to-creole";
  const input = h("input", {
    type: "text", id: "answer", lang: toCreole ? "lou" : "en", "aria-describedby": "question prompt hint",
    autocomplete: "off", autocapitalize: "none", autocorrect: "off", spellcheck: "false",
  });
  const hint = h("p", { id: "hint", class: "soft small" }, toCreole
    ? "If you leave out an accent, we'll show you the right spelling." : "One meaning is enough.");
  const letters = h("div", { class: "letters", role: "group", "aria-label": "Insert a special letter" },
    specialLetters.map((letter) => h("button", {
      type: "button", lang: "lou",
      onclick: () => { input.setRangeText(letter, input.selectionStart, input.selectionEnd, "end"); input.focus(); },
    }, letter)));
  const check = h("button", { type: "submit", class: "button main" }, "Check answer");

  return h("form", {
    onsubmit: (event) => {
      event.preventDefault();
      if (input.readOnly) return;
      if (!input.value.trim()) {
        hint.textContent = "Type an answer first.";
        announce("Type an answer first.");
        input.focus();
        return;
      }
      input.readOnly = true;
      hint.remove();
      letters.remove();
      check.remove();
      answered(toCreole ? logic.checkCreole(input.value, item, creoleWords) : logic.checkEnglish(input.value, item));
    },
  }, h("label", { for: "answer" }, "Your answer"), input, hint, toCreole && letters, check);
}

function feedback({ item, type, direction }, { correct, reason, matched }) {
  const lines = {
    exact: null,
    accents: h("p", {}, "Watch the accents. The correct spelling is ", creole(matched ?? "", "strong"), "."),
    "accents-required": h("p", {}, "The accents matter in this word, because without them it is a different word."),
    wrong: null,
  };
  // Forms that aren't exact equals always get their note. A typed answer that
  // used another form or a second meaning gets it too.
  const usedOtherForm = type === "typed" && correct && (direction === "to-english" || matched !== item.creole);
  const showNote = item.note && (item.forms_differ || (usedOtherForm && (item.variants.length > 0 || item.english_also)));
  return h("div", { id: "feedback", class: `feedback ${correct ? "good" : "bad"}` },
    h("h2", {}, correct ? "Correct" : "Not quite"),
    lines[reason],
    h("p", {}, creole(item.creole, "strong"), ` means “${item.english}”.`),
    showNote && h("p", {}, ...noteText(item.note)));
}

// ---------- Translate ----------

let glossary; // loaded the first time the page is opened

async function loadGlossary() {
  const response = await fetch("data/glossary.json");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return translate.buildIndex((await response.json()).entries);
}

async function translator() {
  const isOpen = () => location.hash === "#/translate";
  if (!glossary) {
    show("Translate", h("p", {}, "Loading the word list…"));
    try {
      glossary = await loadGlossary();
    } catch (error) {
      console.error(error);
      if (isOpen()) {
        show("The word list didn't load",
          h("p", {}, "Check your connection and try again. The lessons still work."),
          h("div", { class: "row" }, button("Try again", translator, true), link("#/", "All units")));
      }
      return;
    }
    if (!isOpen()) return; // they moved to another page while it loaded
  }

  const input = h("input", {
    type: "text", id: "english", lang: "en", maxlength: translate.MAX_LENGTH, "aria-describedby": "english-hint",
    autocomplete: "off", autocapitalize: "none", enterkeyhint: "search",
  });
  const results = h("div");
  show("Translate",
    h("p", {}, "Look up English words and short phrases in the book's word lists. This page can't translate new sentences."),
    h("form", {
      onsubmit: (event) => {
        event.preventDefault();
        const { summary, content } = answer(translate.search(input.value, glossary));
        results.replaceChildren(...content);
        announce(summary);
      },
    },
    h("label", { for: "english" }, "English word or phrase"), input,
    h("p", { id: "english-hint", class: "soft small" }, "For example: “fish”, “good morning” or “How do you say dog?”"),
    h("button", { type: "submit", class: "button main" }, "Look it up")),
    results);
}

const inQuotes = (words) => words.map((word) => `“${word}”`).join(", ");

const GRAMMAR_WORD = "This page doesn't cover this grammar word.";
const AWAITING_REVIEW = "The book's word for this is awaiting review by a fluent speaker.";

// Turns a search result into a one-line summary for screen readers, and the screen content.
function answer({ kind, entries, words, held, grammar, ...result }) {
  const shownFor = result.shownFor;
  const term = translate.shownTerm(result.term);
  const missing = result.missing.map(translate.shownTerm);
  const showingFor = shownFor && `Showing results for “${shownFor}”.`;
  if (kind === "empty") {
    const summary = "Type an English word or phrase first.";
    return { summary, content: [h("p", {}, summary)] };
  }
  if (kind === "held") {
    return { summary: AWAITING_REVIEW, content: [h("h2", {}, `“${shownFor ?? term}”`), h("p", {}, AWAITING_REVIEW)] };
  }
  if (kind === "grammar") {
    return { summary: GRAMMAR_WORD, content: [h("h2", {}, `“${term}”`), h("p", {}, GRAMMAR_WORD)] };
  }
  if (kind === "none") {
    const title = `“${term}” isn't in the book`;
    return { summary: title, content: [h("h2", {}, title),
      h("p", {}, "Nothing in the book's word lists matches. Check the spelling, or try another word with a similar meaning.")] };
  }
  const reviewed = h("p", { class: "soft small" }, "From the book. A fluent speaker hasn't reviewed these entries yet.");
  if (kind === "separate-words") {
    const title = "Words found one at a time";
    const warning = "These are separate words, not a translated sentence.";
    const negative = missing.filter((word) => translate.NEGATIVES.has(word));
    return {
      summary: [`${title}.`, warning, missing.length && `Not in the book: ${missing.join(", ")}.`,
        grammar.length && `Grammar words this page doesn't cover: ${grammar.join(", ")}.`,
        held.length && `Awaiting review: ${held.join(", ")}.`].filter(Boolean).join(" "),
      content: [
        h("h2", {}, title),
        h("p", { class: "notice" }, h("strong", {}, warning)),
        missing.length > 0 && h("p", {}, h("strong", {}, "Not in the book as single words: "), `${inQuotes(missing)}.`),
        ...grammar.map((word) => h("p", {}, h("strong", {}, `“${word}”: `), GRAMMAR_WORD)),
        negative.length > 0 && h("p", {}, `Without ${inQuotes(negative)}, the words below can suggest the opposite of what you typed.`),
        reviewed,
        ...held.flatMap((word) => [h("h3", {}, `“${word}”`), h("p", {}, AWAITING_REVIEW)]),
        ...words.flatMap((found) => [h("h3", {}, `“${translate.shownTerm(found.word)}”`),
          found.shownFor && h("p", {}, `Showing results for “${found.shownFor}”.`), toBeNote(found), entryList(found.entries)]),
      ].filter(Boolean),
    };
  }
  const count = entries.length > 1 ? `${entries.length} entries` : "1 entry";
  const title = `“${shownFor ?? term}”: ${count} in the book`;
  return { summary: [showingFor, title].filter(Boolean).join(" "),
    content: [h("h2", {}, title), showingFor && h("p", {}, showingFor), toBeNote({ shownFor }), reviewed, entryList(entries)].filter(Boolean) };
}

// For "am", "is" and "are", which could be any of the book's entries.
const toBeNote = ({ shownFor }) => shownFor === "to be"
  && h("p", {}, "The book has more than one entry for “to be”. This page can't tell which one fits your sentence.");

const entryList = (entries) => h("ul", { class: "cards" }, entries.map(entryCard));

function entryCard(entry) {
  const forms = [entry.creole, ...entry.variants];
  const lessonPages = [...new Set(entry.also_in_lessons.map((place) => place.source_page))];
  const where = entry.section === "glossary" ? `Book page ${entry.source_page}, glossary` : `Book page ${entry.source_page}, lesson word list`;
  return h("li", { class: "card word" },
    entry.label && h("p", {}, h("span", { class: "tag" }, entry.label)),
    h("p", { class: "word-creole" }, ...formList(forms)),
    entry.part_of_speech && h("p", { class: "soft" }, translate.partName(entry.part_of_speech)),
    h("p", { class: "word-english" }, translate.shownEnglish(entry)),
    translate.isNegativeMarker(entry) && h("p", {}, creole("pa"), " makes a sentence negative. This page can't build negative sentences for you."),
    entry.hidden_meanings && h("p", { class: "small" }, "The book gives another meaning, which is awaiting review by a fluent speaker."),
    entry.pair && h("p", {}, "The book lists these as a pair, with the meanings in the same order."),
    forms.join(", ") !== entry.printed && h("p", { class: "small" }, "Printed in the book as ", creole(entry.printed), "."),
    h("p", { class: "soft small" }, where,
      lessonPages.length > 0 && `. Also on page${lessonPages.length > 1 ? "s" : ""} ${lessonPages.join(" and ")}`));
}

// ---------- About ----------

function about() {
  const { title, edition } = data.source;
  const [bookName, subtitle] = title.split(": ");
  show("About this app",
    h("p", {}, "This app teaches first words and phrases in Louisiana Creole, also called Kouri-Vini, to complete beginners."),
    h("h2", {}, "Where the words come from"),
    h("p", {}, "All the Creole here comes from ", h("cite", {}, creole(bookName), `: ${subtitle}`), ` (${edition}) by N.A. Wendte, Oliver Mayeux and Herbert Wiltz. The authors dedicated the book to the public domain. They were not involved in making this app and have not endorsed it.`),
    h("p", {}, "The lesson explanations and topic groupings were written for this app."),
    h("p", {}, "The Translate page looks words up in the book's glossary and lesson word lists. It runs in your browser, so what you type isn't sent anywhere."),
    h("p", {}, h("a", { href: "#/how-it-works" }, "How it works"), " explains how the app was built and why it doesn't use AI translation."),
    h("h2", {}, "Spelling and usage vary"),
    h("p", {}, "Louisiana Creole differs from place to place and from family to family. You may hear or see other words, sounds and spellings than the ones here. This app follows the book's spelling."),
    h("h2", {}, "Awaiting review"),
    h("p", {}, "A fluent speaker has not reviewed this content yet, so there may be mistakes. Three sentences in Unit 6 are marked “Translation awaiting review”. The book prints them without English, so their English was worked out from its glossary."),
    h("p", {}, "There are no recordings yet."),
    h("h2", {}, "Your progress"),
    h("p", {}, "Your progress is saved only in this browser. Nothing is sent anywhere."));
}

// ---------- Choosing the screen ----------

function route() {
  document.querySelector("dialog")?.close();
  const [, unitNumber, page] = location.hash.match(/^#\/unit\/(\d+)(?:\/(\w+))?$/) ?? [];
  if (location.hash === "#/about") return about();
  if (location.hash === "#/how-it-works") return show("How it works", howItWorks(h, creole));
  if (location.hash === "#/translate") return translator();
  const index = data.units.findIndex((unit) => unit.number === Number(unitNumber));
  if (index < 0) return home();
  const unit = data.units[index];
  if (!logic.isUnlocked(data.units, index, progress.state)) {
    return show(`Unit ${unit.number} is locked`,
      h("p", {}, `Score 80% or more on the Unit ${unit.number - 1} quiz to open it.`), link("#/", "All units", true));
  }
  return ({ lesson, cards: flashcards, quiz }[page] ?? unitMenu)(unit);
}

document.querySelector(".skip").addEventListener("click", (event) => {
  event.preventDefault(); // the address after # is used for screens
  main.focus();
});

try {
  const response = await fetch("data/lessons.json");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  data = await response.json();
  creoleWords = logic.allCreoleWords(data);
  const typed = data.units.flatMap((u) => u.items).filter(logic.canTypeCreole).flatMap(logic.creoleForms).join("").toLowerCase();
  specialLetters = [...new Set(typed.match(/[^\x00-\x7F]/g))].sort((a, b) => a.localeCompare(b));
  window.addEventListener("hashchange", route);
  route();
} catch (error) {
  console.error(error);
  show("The lessons didn't load", h("p", {}, "Check your connection and reload the page. If you opened the file directly from a folder, see the README for how to start the app."));
}
