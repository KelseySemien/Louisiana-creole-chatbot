"""
Build the translation database from JSON.
CSC525 - NLP Course Project
"""

import json
import sys
from pathlib import Path

def main():
    """Build the translations database."""
    # Check if JSON file exists
    json_path = Path("data/translations.json")
    
    if not json_path.exists():
        print("❌ translations.json not found in data/ folder.")
        print("   Creating a minimal database...")
        
        # Create minimal database
        os.makedirs("data", exist_ok=True)
        translations = [
            {"english": "hello", "creole": "Bonjour"},
            {"english": "thank you", "creole": "Mesi anpil"},
            {"english": "how are you", "creole": "Koman ou ye?"},
            {"english": "i am from louisiana", "creole": "Mo soti Lwizyàn"},
            {"english": "goodbye", "creole": "Orevwar"},
            {"english": "please", "creole": "Silvouplet"},
            {"english": "yes", "creole": "Wi"},
            {"english": "no", "creole": "Non"},
            {"english": "i love you", "creole": "Mo renmen ou"},
            {"english": "water", "creole": "Dlo"},
            {"english": "coffee", "creole": "Kafé"},
            {"english": "bread", "creole": "Pen"},
            {"english": "milk", "creole": "Lét"},
            {"english": "meat", "creole": "Vyann"},
            {"english": "fish", "creole": "Pwason"},
            {"english": "chicken", "creole": "Poul"},
            {"english": "beautiful", "creole": "Bèl"},
            {"english": "good", "creole": "Bon"},
            {"english": "bad", "creole": "Move"},
            {"english": "big", "creole": "Grò"},
            {"english": "small", "creole": "Ti"},
            {"english": "hot", "creole": "Cho"},
            {"english": "cold", "creole": "Fret"},
            {"english": "the house", "creole": "Kaz la"},
            {"english": "the book", "creole": "Liv la"},
        ]
        
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(translations, f, indent=2, ensure_ascii=False)
        
        print(f"✅ Created database with {len(translations)} translations.")
    else:
        with open(json_path, "r", encoding="utf-8") as f:
            translations = json.load(f)
        print(f"✅ Loaded {len(translations)} translations from {json_path}")
    
    print("\n" + "="*50)
    print("Translation Database Built Successfully!")
    print(f"   File: {json_path}")
    print(f"   Entries: {len(translations)}")
    print("\nTo run the translator:")
    print("   python src/translator.py")
    print("="*50)

if __name__ == "__main__":
    import os
    main()