"""
Louisiana Creole Translator
CSC525 - NLP Course Project
Simple rule-based translator with NLP preprocessing
"""

import json
import re
import spacy
from spacy.lang.en import English
from spacy.matcher import PhraseMatcher
from pathlib import Path

# Load spaCy model for NLP preprocessing
try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    print("Downloading spaCy model...")
    import subprocess
    subprocess.run(["python", "-m", "spacy", "download", "en_core_web_sm"])
    nlp = spacy.load("en_core_web_sm")

class CreoleTranslator:
    """
    A simple rule-based translator for English to Louisiana Creole.
    Uses spaCy for tokenization, lemmatization, and phrase matching.
    """
    
    def __init__(self, data_path="data/translations.json"):
        """Initialize the translator with a translation database."""
        self.translations = self._load_translations(data_path)
        self._build_lookup_tables()
        print(f"✅ Loaded {len(self.translations)} translation pairs")
    
    def _load_translations(self, data_path):
        """Load translations from JSON file."""
        try:
            with open(data_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except FileNotFoundError:
            print(f"❌ Data file not found: {data_path}")
            print("   Please ensure the file exists in the data/ folder.")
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
    
    def _preprocess(self, text):
        """Preprocess input text using spaCy."""
        # Process with spaCy
        doc = nlp(text)
        
        # Extract lemmas, entities, and noun phrases
        lemmas = [token.lemma_.lower() for token in doc if not token.is_stop and token.is_alpha]
        entities = [(ent.text.lower(), ent.label_) for ent in doc.ents]
        noun_phrases = [chunk.text.lower() for chunk in doc.noun_chunks]
        
        return {
            "original": text,
            "lemmas": lemmas,
            "entities": entities,
            "noun_phrases": noun_phrases,
            "tokens": [token.text.lower() for token in doc if token.is_alpha]
        }
    
    def translate(self, text):
        """
        Translate English to Louisiana Creole.
        Returns a tuple (translation, confidence).
        """
        if not text or not text.strip():
            return "No input provided", 0.0
        
        # Preprocess the input
        processed = self._preprocess(text)
        text_lower = text.lower().strip()
        
        # Strategy 1: Exact match (highest confidence)
        if text_lower in self.exact_match:
            return self.exact_match[text_lower], 1.0
        
        # Strategy 2: Phrase match (high confidence)
        for phrase, creole in self.phrase_match.items():
            if phrase in text_lower or text_lower in phrase:
                return creole, 0.85
        
        # Strategy 3: Noun phrase matching (medium confidence)
        for np in processed["noun_phrases"]:
            if np in self.exact_match:
                return self.exact_match[np], 0.75
        
        # Strategy 4: Word-by-word matching (low confidence)
        translations = []
        matched_words = []
        for word in processed["tokens"]:
            if word in self.word_match:
                translations.append(self.word_match[word])
                matched_words.append(word)
        
        if translations:
            # Join translations with spaces
            result = " ".join(translations)
            confidence = min(0.6, 0.3 + (len(matched_words) / len(processed["tokens"])) * 0.3)
            return result, confidence
        
        # Strategy 5: Entity matching (if any entities found)
        for entity, label in processed["entities"]:
            if entity in self.exact_match:
                return self.exact_match[entity], 0.7
        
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
        print("="*60 + "\n")
        
        while True:
            user_input = input("English: ").strip()
            
            if user_input.lower() in ['quit', 'exit']:
                print("\nAu revoir! (Goodbye!)")
                break
            
            if user_input.lower() == 'help':
                self._show_help()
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

# ============================================================
# Main execution
# ============================================================
if __name__ == "__main__":
    import sys
    
    # Check if data file exists
    data_path = "data/translations.json"
    if not Path(data_path).exists():
        print(f"❌ Data file not found: {data_path}")
        print("   Creating data directory and sample file...")
        import os
        os.makedirs("data", exist_ok=True)
        print("   Please run python build_translations.py first")
        sys.exit(1)
    
    # Create translator and start interactive session
    translator = CreoleTranslator(data_path)
    translator.translate_interactive()