"""
Louisiana Creole Translator - NLTK Version
Simple rule-based translator using NLTK for NLP preprocessing
CSC525 - NLP Course Project
MODIFIED for auto-py-to-exe packaging
"""

import json
import re
import sys
import os
from pathlib import Path

# Try to import NLTK
try:
    import nltk
    from nltk.tokenize import word_tokenize
    from nltk.stem import PorterStemmer
    from nltk.corpus import stopwords
    NLTK_AVAILABLE = True
except ImportError:
    print("⚠️ NLTK not installed. Running in basic mode.")
    NLTK_AVAILABLE = False

# Download NLTK data if available
if NLTK_AVAILABLE:
    try:
        nltk.data.find('tokenizers/punkt')
        nltk.data.find('corpora/stopwords')
    except LookupError:
        print("⏳ Downloading NLTK data...")
        nltk.download('punkt')
        nltk.download('stopwords')
        nltk.download('punkt_tab')

# ============================================================
# CRITICAL: Resource path function for PyInstaller
# ============================================================
def resource_path(relative_path):
    """
    Get the absolute path to a resource.
    Works for development and for PyInstaller packaged executables.
    """
    try:
        base_path = sys._MEIPASS
    except Exception:
        base_path = os.path.abspath(".")
    
    return os.path.join(base_path, relative_path)

# Words that negate. If one of these appears in the input and the dictionary has
# no entry for it, word-by-word translation would flip the sentence's meaning.
NEGATORS = {"no", "not", "nor", "never", "n't", "cannot"}


class CreoleTranslator:
    """
    Simple rule-based translator using NLTK for preprocessing.
    Maps English phrases to Louisiana Creole using pattern matching.
    """
    
    def __init__(self, data_path="data/translations.json"):
        """Initialize the translator with a translation database."""
        # Use resource_path to find the data file
        self.data_path = resource_path(data_path)
        self.translations = self._load_translations(self.data_path)
        self._build_lookup_tables()
        self.stemmer = PorterStemmer() if NLTK_AVAILABLE else None
        self.stop_words = set(stopwords.words('english')) if NLTK_AVAILABLE else set()
        print(f"✅ Loaded {len(self.translations)} translation pairs")
    
    def _load_translations(self, data_path):
        """Load translations from JSON file."""
        try:
            with open(data_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except FileNotFoundError:
            print(f"❌ Data file not found: {data_path}")
            print("   Please ensure data/translations.json exists.")
            return []
    
    def _build_lookup_tables(self):
        """Build lookup tables for fast matching."""
        self.exact_match = {}      # Exact phrase match
        self.word_match = {}       # Single word match
        self.phrase_match = {}     # Multi-word phrase match
        
        # Sort by length (longest first) for multi-word phrases
        sorted_translations = sorted(
            self.translations, 
            key=lambda x: len(x["english"].split()), 
            reverse=True
        )
        
        for item in sorted_translations:
            english = item["english"].lower()
            creole = item["creole"]
            
            # Store exact match
            self.exact_match[english] = creole
            
            # For phrase matching, store the full phrase
            words = english.split()
            if len(words) > 1:
                self.phrase_match[english] = creole
            
            # For word matching, store individual words (single words only)
            if len(words) == 1:
                self.word_match[english] = creole
    
    def _tokenize(self, text):
        """Tokenize text using NLTK or fallback to simple split."""
        if NLTK_AVAILABLE:
            try:
                return word_tokenize(text.lower())
            except:
                return text.lower().split()
        return text.lower().split()
    
    def _remove_stopwords(self, tokens):
        """Remove stopwords if NLTK is available.

        A stopword that has its own dictionary entry ("no", "and", "on", ...) is
        kept: dropping it would silently delete part of the meaning.
        """
        if NLTK_AVAILABLE and self.stop_words:
            return [t for t in tokens
                    if t not in self.stop_words or t in self.word_match]
        return tokens
    
    def _stem(self, tokens):
        """Stem tokens if NLTK is available."""
        if self.stemmer:
            return [self.stemmer.stem(t) for t in tokens]
        return tokens
    
    def _preprocess(self, text):
        """Full preprocessing pipeline."""
        tokens = self._tokenize(text)
        tokens = self._remove_stopwords(tokens)
        tokens = self._stem(tokens)
        return tokens
    
    def translate(self, text):
        """
        Translate English to Louisiana Creole.
        Returns a tuple (translation, confidence).
        """
        if not text or not text.strip():
            return "No input provided", 0.0
        
        text_lower = text.lower().strip()
        
        # Strategy 1: Exact match (highest confidence)
        if text_lower in self.exact_match:
            return self.exact_match[text_lower], 1.0
        
        # Strategy 2: Phrase match (high confidence)
        for phrase, creole in self.phrase_match.items():
            if phrase in text_lower or text_lower in phrase:
                return creole, 0.85
        
        # Strategy 3: Word-by-word translation
        tokens = self._tokenize(text_lower)

        # A negator we cannot translate would otherwise vanish and leave an
        # affirmative translation of a negative sentence ("not good" -> "Bon").
        # Refuse rather than return the opposite meaning.
        if any(t in NEGATORS and t not in self.word_match for t in tokens):
            return "Mo pa konprann (I don't understand)", 0.0

        tokens = self._remove_stopwords(tokens)
        
        translations = []
        matched_words = []
        for token in tokens:
            if token in self.word_match:
                translations.append(self.word_match[token])
                matched_words.append(token)
        
        if translations:
            result = " ".join(translations)
            confidence = min(0.6, 0.3 + (len(matched_words) / max(1, len(tokens))) * 0.3)
            return result, confidence
        
        # No match found
        return "Mo pa konprann (I don't understand)", 0.0
    
    def translate_interactive(self):
        """Interactive translation session."""
        print("\n" + "="*60)
        print("Louisiana Creole Translator")
        print("="*60)
        print("Enter English sentences to translate.")
        print("Type 'quit' or 'exit' to stop.")
        print("Type 'help' to see supported phrases.")
        print("Type 'stats' to see translation statistics.")
        print("="*60 + "\n")
        
        while True:
            try:
                user_input = input("English: ").strip()
            except KeyboardInterrupt:
                print("\n\nGoodbye!")
                break
            
            if user_input.lower() in ['quit', 'exit']:
                print("\nAu revoir! (Goodbye!)")
                break
            
            if user_input.lower() == 'help':
                self._show_help()
                continue
            
            if user_input.lower() == 'stats':
                self._show_stats()
                continue
            
            translation, confidence = self.translate(user_input)
            
            # Display confidence level
            if confidence >= 0.8:
                print(f"Louisiana Creole: {translation} (✓)")
            elif confidence >= 0.5:
                print(f"Louisiana Creole: {translation} (?)")
            else:
                print(f"Louisiana Creole: {translation}")
            print()
    
    def _show_help(self):
        """Display supported phrases."""
        print("\n" + "-"*40)
        print("Supported Phrases (sample):")
        print("-"*40)
        phrases = list(self.exact_match.items())[:20]
        for eng, cre in phrases:
            print(f"  {eng} → {cre}")
        print(f"\nTotal: {len(self.exact_match)} phrases loaded.")
        print("-"*40 + "\n")
    
    def _show_stats(self):
        """Show translation statistics."""
        print("\n" + "-"*40)
        print("Translation Statistics:")
        print("-"*40)
        print(f"  Total phrases: {len(self.exact_match)}")
        print(f"  Single words: {len(self.word_match)}")
        print(f"  Multi-word phrases: {len(self.phrase_match)}")
        print(f"  NLTK available: {NLTK_AVAILABLE}")
        print("-"*40 + "\n")

def main():
    """Main entry point."""
    # Check if data file exists using resource_path
    data_path = resource_path("data/translations.json")
    if not os.path.exists(data_path):
        print(f"❌ Data file not found: {data_path}")
        print("   Please ensure data/translations.json exists.")
        input("Press Enter to exit...")
        return
    
    # Create translator and start interactive session
    translator = CreoleTranslator(data_path)
    translator.translate_interactive()

if __name__ == "__main__":
    main()