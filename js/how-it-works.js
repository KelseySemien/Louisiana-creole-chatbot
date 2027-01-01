// The "How it works" page: what the app does and what testing AI translation showed.
// It gives summary numbers only. The test sentences and the models' output stay private.

// Each count is out of `pairs`. The page works out the percentages.
export const EXACT_MATCHES = [
  { group: "Sentences in the models' published data", pairs: 139, results: [["kreyol-mt", 68], ["kreyol-mt-pubtrain", 2]] },
  { group: "Unseen sentences", pairs: 332, results: [["kreyol-mt", 2], ["kreyol-mt-pubtrain", 1]] },
];

// chrF++ on the 332 unseen pairs, with 95% margins of error.
export const SCORES = [
  ["kreyol-mt", "42.5", "1.0"],
  ["kreyol-mt-pubtrain", "42.3", "1.2"],
];
export const COPIED_ENGLISH = ["17.1", "0.7"];

export const percent = (count, pairs) => `${(100 * count / pairs).toFixed(1)}%`;

const PAPER = "https://aclanthology.org/2025.wmt-1.28.pdf";

// h and creole are the element helpers from app.js.
export function howItWorks(h, creole) {
  const p = (...content) => h("p", {}, ...content);
  const a = (href, text) => h("a", { href }, text);
  const more = (title, ...content) => h("details", {}, h("summary", {}, title), h("div", {}, ...content));
  const points = (...items) => h("ul", {}, items.map((item) => h("li", {}, ...[item].flat())));

  return [
    p("Learn Kouri-Vini teaches beginners Louisiana Creole. This page explains how it was built, and why it doesn't use AI to translate."),

    h("h2", {}, "The problem"),
    p("Louisiana Creole, also called Kouri-Vini, is an endangered language with few digital resources. A learner who gets a confident but wrong translation may have no easy way to notice, and could go on to repeat the mistake."),

    h("h2", {}, "What I built"),
    p("All the Creole in the app comes from one book, ", h("cite", {}, creole("Ti Liv Kréyòl")), " (first edition, 2017). Its authors dedicated it to the public domain, so anyone may reuse it."),
    diagram(h),
    p("The Translate page looks words up, like a dictionary. If the book has no match, it says so. A gap is easy to see, but a made-up answer can look just like a real one."),
    more("Technical details: the app",
      points(
        "The app is plain HTML, CSS and JavaScript. It runs in the browser. There are no accounts, and nothing you type is sent anywhere.",
        "The lessons have 92 words and phrases. The Translate page has 1,805 entries, copied from the book's glossary and lesson word lists by a script.",
        "An AI tool compared 50 random entries, and the 21 entries that run over two lines, with images of the book's pages. It found no differences. This checks the copying, not the Creole.",
        "A search matches a whole phrase, then a single word, then each word separately. It never joins separate words into a sentence.",
        ["The code and tests are ", a("https://github.com/KelseySemien/Louisiana-creole-chatbot", "on GitHub"), "."])),

    h("h2", {}, "Testing AI translation"),
    p("AI translation could cover far more than a word list, so I tested it before deciding. I used two public models from the same research project, ", model(h, "kreyol-mt"), " and ", model(h, "kreyol-mt-pubtrain"), "."),
    p("Each one translated 471 English sentences and phrases into Louisiana Creole. A program then compared the results with the published Creole version of each one."),
    p("Some of those pairs also appear in data the researchers published with the models. The fairest test is the 332 pairs that don't:"),
    h("table", { class: "scores" },
      h("caption", {}, "Similarity to the published Creole version, 332 unseen pairs"),
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Model"), h("th", { scope: "col" }, "Score out of 100"))),
      h("tbody", {},
        SCORES.map(([name, score, margin]) => h("tr", {}, h("th", { scope: "row" }, name), h("td", {}, `${score} (±${margin})`))),
        h("tr", {}, h("th", { scope: "row" }, "For comparison: the English, left untranslated"), h("td", {}, `${COPIED_ENGLISH[0]} (±${COPIED_ENGLISH[1]})`)))),
    h("p", { class: "notice" }, h("strong", {}, "A score of 42 doesn't mean 42% of the translations were correct."), " The score, called chrF++, measures how many short runs of letters and words two texts share. It can't tell whether a translation means the right thing."),
    p("The ± is the margin of error. The two models' scores are too close to call either one better."),
    p("I also counted exact matches, where a model gave the published version word for word. Most sentences can be translated in several ways, so exact matches should be rare."),
    chart(h),
    more("Technical details: the test",
      points(
        ["The models are ", a("https://huggingface.co/jhu-clsp/kreyol-mt", "kreyol-mt"), " and ", a("https://huggingface.co/jhu-clsp/kreyol-mt-pubtrain", "kreyol-mt-pubtrain"), ". The first was trained on public and private data, the second on public data only."],
        "Both used the same settings: 4 beams, length penalty 0.4, at most 200 new tokens, and no random sampling.",
        "The public data has 1,570 pairs of Louisiana Creole and English for training, which is very little for a translation model.",
        "The pairs I tested come from four publications of Louisiana folklore, from 1888 to 1895, and from an academic language database.",
        "“Unseen” means the pair isn't in the project's published training, validation or test data. I can't check the private data.",
        "139 pairs match the published validation or test data, except for one borderline case. None match the published training data, so kreyol-mt-pubtrain should not have trained on them.",
        "Margins are 95% intervals from resampling the sentences 1,000 times.",
        "An exact match ignores capitals and punctuation, but not spelling.")),

    h("h2", {}, "What I found"),
    p("On the 139 pairs from the published data, ", model(h, "kreyol-mt"), " matched the published version word for word almost half the time. On unseen pairs, it almost never did. The other model rarely matched on either group."),
    p(h("strong", {}, "The results suggest kreyol-mt had seen many of these test answers."), " They don't prove it. But if it had, its scores on those pairs would partly measure memory, not translation skill. That is why my main result uses only the 332 unseen pairs."),
    p("I wasn't the first to report this kind of problem. In a ", a(PAPER, "2025 research paper"), ", the organizers of a Creole translation competition, including one of the model's creators, said ", model(h, "kreyol-mt"), " had been trained on parts of the public test data for five other languages. My results suggest the same may be true for Louisiana Creole."),
    more("Technical details: the paper",
      points(
        ["The paper is ", a(PAPER, "“Findings of the First Shared Task for Creole Language Machine Translation at WMT25”"), " by Robinson and others (2025)."],
        "It calls the problem data contamination. The five languages it lists are Sãotomense, Kabuverdianu, Papiamento, Principense and Guinea-Bissau Creole. It doesn't report a result for Louisiana Creole.",
        "The cause it gives: the public and private versions of the data were split into training and test sets separately, so a sentence could be test data in one and training data in the other.",
        "It also says each model's own training and test sets did not overlap. The problem comes from testing kreyol-mt on the public test set.")),

    h("h2", {}, "My decision"),
    p("I kept AI translation out of the app until a fluent speaker rates its output. The automatic scores can't tell me whether a sentence is right, unnatural, offensive or the opposite of what was meant. A beginner would have no way to tell either."),
    p("Until then, the app shows only what the book says."),

    h("h2", {}, "Limits"),
    points(
      "These results are preliminary.",
      "No fluent speaker has reviewed the test sentences or the app.",
      "Automatic scores can't judge meaning. They also compare against a single published version, so a good translation in other words or another spelling scores low.",
      "Most of the test sentences are from 19th-century folk tales. Results on everyday modern language could be different.",
      "The two groups of sentences come mostly from different sources, which may explain part of the difference between them."),

    h("h2", {}, "About the developer"),
    p("I'm Kelsey Semien. I designed and directed this project and made the final decisions. AI coding tools wrote the code and ran the tests under my direction."),
    h("ul", {},
      h("li", {}, a("https://github.com/KelseySemien", "Kelsey Semien on GitHub")),
      h("li", {}, a("https://www.linkedin.com/in/kelsey-semien-08153470/", "Kelsey Semien on LinkedIn"))),
  ];
}

const model = (h, name) => h("span", { class: "model" }, name);

// One book feeds both halves of the app. It's made of ordinary text, so it reads in order and wraps on a phone.
function diagram(h) {
  const box = (title, text, type = "") => h("div", { class: `box ${type}` }, h("strong", {}, title), h("span", {}, text));
  const arrow = () => h("span", { class: "arrow", "aria-hidden": "true" }, "↓");
  return h("figure", { class: "flow" },
    h("figcaption", {}, "How the book becomes the app"),
    box("One public domain book", "The only source of Creole", "source"),
    arrow(),
    h("div", { class: "branches" },
      h("div", {}, h("h3", {}, "To learn"), box("92 chosen words and phrases", "Grouped into six units"),
        arrow(), box("Lessons, flashcards and quizzes", "For learning step by step", "end")),
      h("div", {}, h("h3", {}, "To look words up"), box("1,805 word list entries", "Copied from the book by a script"),
        arrow(), box("Translate page", "Match: shows the entry and its page number. No match: says it isn't in the book.", "end"))));
}

// The bars are decoration. Every name, count and percentage is also text.
function chart(h) {
  const first = EXACT_MATCHES[0].results[0][0];
  return h("figure", { class: "chart" },
    h("figcaption", {}, "Translations that matched word for word", h("span", {}, "A full-width bar would be 100%.")),
    EXACT_MATCHES.map(({ group, pairs, results }) => [
      h("h3", {}, `${group} (${pairs} pairs)`),
      h("ul", {}, results.map(([name, count]) => h("li", {},
        h("span", { class: "bar-name" }, h("strong", {}, name), ` ${count} of ${pairs}`),
        h("span", { class: "bar-value" }, percent(count, pairs)),
        h("span", { class: "bar-track", "aria-hidden": "true" },
          h("span", { class: `bar ${name === first ? "" : "second"}`, style: `width: ${percent(count, pairs)}` }))))),
    ]).flat());
}
