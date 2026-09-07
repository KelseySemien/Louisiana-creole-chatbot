# 🗣️ Louisiana Creole Translator Chatbot

A closed-domain, rule-based chatbot that translates English phrases into Louisiana Creole. Designed as a language preservation tool, this chatbot provides reliable translations for common phrases, numbers, days, months, and essential vocabulary.

## 📋 Project Overview

Louisiana Creole is a severely endangered language with a limited corpus of digitized resources. This chatbot aims to support language preservation by providing an accessible, easy-to-use translation tool. The system operates within a well-defined scope: mapping user-provided English text to corresponding Creole translations.

- **Domain:** Closed-domain (specializes exclusively in English → Creole translation)
- **Dataset:** 183 curated translation pairs covering greetings, numbers, time, prepositions, and essential verbs
- **Approach:** Rule-based NLP with NLTK preprocessing (tokenization, stopword removal, stemming)
- **Accessibility:** Packaged as a standalone Windows executable (no Python installation required)


## 🚀 How to Run

### Option 1: Run the Executable (Windows)

1. Download the standalone executable from the project repository.
2. Double-click `translator_nltk.exe` to launch the chatbot.
3. Type English phrases at the prompt and receive Creole translations.

### Option 2: Run from Source Code (Python)

**Prerequisites:**
- Python 3.7+
- NLTK 3.8.0+

**Installation:**

```bash
# Clone the repository
git clone https://github.com/KelseySemien/louisiana-creole-chatbot.git
cd louisiana-creole-chatbot

# Install dependencies
pip install -r requirements.txt

# Download NLTK data (first time only)
python -c "import nltk; nltk.download('punkt')"
python -c "import nltk; nltk.download('stopwords')"

# Run the chatbot
python src/translator_nltk.py


💬 How to Use the Chatbot
Interaction:

Type an English phrase and press Enter.

The chatbot will respond with the Creole translation.

Confidence indicators:

✓ = High confidence (exact or partial phrase match)

? = Medium confidence (word-by-word translation)


Built-in Commands:

Command	Action
help	Display a sample of supported phrases
stats	Show translation statistics (total pairs, cache hits)
quit or exit	Exit the chatbot

🧠 How It Works
The chatbot employs a multi-tiered matching strategy:

Exact Match: Searches for the entire user input against known phrases.

Partial Phrase Match: Finds known multi-word expressions within longer sentences.

Word-by-Word Translation: Translates individual recognized words and concatenates them.

Preprocessing with NLTK:

Tokenization (word_tokenize)

Stopword removal (common English words)

Stemming (PorterStemmer)

📊 Dataset
The translation dataset (data/translations.json) contains 183 translation pairs covering:

Category	Examples
Greetings	"hello" → "Bonjour", "thank you" → "Mèsi"
Numbers	"one" → "Enn", "ten" → "Dis"
Days/Months	"monday" → "Lindi", "january" → "Janvié"
Time	"today" → "Jordi", "morning" → "Granmatin"
Essential Verbs	"to go" → "aller", "to eat" → "manger"
Complete Sentences	"today is monday" → "Jodi sé lendi"
Expanding the Dataset:
Users can add new translation pairs by editing data/translations.json in the same format ("English phrase": "Creole translation").

🛠️ Technologies Used
Python 3.7+ - Core programming language

NLTK (Natural Language Toolkit) - Tokenization, stopword removal, stemming

JSON - Dataset storage and loading

PyInstaller - Packaging as standalone executable

🔮 Future Improvements
Add audio pronunciation guides for Creole words

Expand dataset to 500+ translation pairs

Implement interactive language learning exercises

Create a web-based interface (Flask/Streamlit)