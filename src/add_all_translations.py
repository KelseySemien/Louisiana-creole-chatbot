"""
Add all new translations to the database
CSC525 - NLP Course Project
"""

import json
from pathlib import Path

# All new translations organized by category
NEW_TRANSLATIONS = [
    # Days of the Week
    {"english": "monday", "creole": "Lindi"},
    {"english": "tuesday", "creole": "Mardi"},
    {"english": "wednesday", "creole": "Mèkrèdi"},
    {"english": "thursday", "creole": "Jèdi"},
    {"english": "friday", "creole": "Vendredi"},
    {"english": "saturday", "creole": "Sanmdi"},
    {"english": "sunday", "creole": "Dimansh"},
    {"english": "today is monday", "creole": "Jodi sé lendi"},
    {"english": "i go to church on sunday", "creole": "Mo alé légliz dimanch"},
    
    # Months of the Year
    {"english": "january", "creole": "Janvyé"},
    {"english": "february", "creole": "Févryé"},
    {"english": "march", "creole": "Mars"},
    {"english": "april", "creole": "Avril"},
    {"english": "may", "creole": "Mê"},
    {"english": "june", "creole": "Jwin"},
    {"english": "july", "creole": "Jwiyé"},
    {"english": "august", "creole": "Out"},
    {"english": "september", "creole": "Septamnb"},
    {"english": "october", "creole": "Òktòb"},
    {"english": "november", "creole": "Novanmb"},
    {"english": "december", "creole": "Desanmb"},
    {"english": "he was born in january", "creole": "Li né mwa janvyé"},
    
    # Time Words
    {"english": "day", "creole": "Jou"},
    {"english": "night", "creole": "Lannwit"},
    {"english": "morning", "creole": "Matin"},
    {"english": "afternoon", "creole": "Aprémidi"},
    {"english": "evening", "creole": "Swa"},
    {"english": "today", "creole": "Jòrdi"},
    {"english": "tomorrow", "creole": "Dmin"},
    {"english": "yesterday", "creole": "Iyèr"},
    {"english": "week", "creole": "Smènn"},
    {"english": "month", "creole": "Mwa"},
    {"english": "year", "creole": "Lanné"},
    {"english": "tomorrow is friday", "creole": "Demen sé vandredi"},
    
    # Numbers 1-20
    {"english": "one", "creole": "Ènn"},
    {"english": "two", "creole": "Dé"},
    {"english": "three", "creole": "Trwa"},
    {"english": "four", "creole": "Kat"},
    {"english": "five", "creole": "Sink"},
    {"english": "six", "creole": "Sis"},
    {"english": "seven", "creole": "Sèt"},
    {"english": "eight", "creole": "Wit"},
    {"english": "nine", "creole": "Nèf"},
    {"english": "ten", "creole": "Dis"},
    {"english": "eleven", "creole": "Onz"},
    {"english": "twelve", "creole": "Douz"},
    {"english": "thirteen", "creole": "Trèz"},
    {"english": "fourteen", "creole": "Katòrz"},
    {"english": "fifteen", "creole": "Kenz"},
    {"english": "sixteen", "creole": "Sèz"},
    {"english": "seventeen", "creole": "Disèt"},
    {"english": "eighteen", "creole": "Dizwit"},
    {"english": "nineteen", "creole": "Disnèf"},
    {"english": "twenty", "creole": "Venn"},
    
    # Numbers (Tens and Hundreds)
    {"english": "thirty", "creole": "Trann"},
    {"english": "forty", "creole": "Karant"},
    {"english": "fifty", "creole": "Sinkant"},
    {"english": "sixty", "creole": "Swasant"},
    {"english": "seventy", "creole": "Swasant-dis"},
    {"english": "eighty", "creole": "Katrè-venn"},
    {"english": "ninety", "creole": "Katrè-venn-dis"},
    {"english": "one hundred", "creole": "San"},
    {"english": "one thousand", "creole": "Mil"},
    {"english": "twenty one", "creole": "Venn-en"},
    {"english": "thirty five", "creole": "Trann-senk"},
    {"english": "forty two", "creole": "Karant-dé"},
    {"english": "one hundred one", "creole": "San-en"},
    
    # Prepositions
    {"english": "before", "creole": "Avan"},
    {"english": "he arrived before me", "creole": "Li té rivé avan mò"},
    {"english": "after", "creole": "Apré"},
    {"english": "he arrived after me", "creole": "Li té rivé apré mò"},
    {"english": "until", "creole": "Jishká"},
    {"english": "he is staying until tomorrow", "creole": "Li va rèsté isit ishká démin"},
    {"english": "from", "creole": "Dépi"},
    {"english": "since", "creole": "Dipi"},
    {"english": "through", "creole": "Atravèr"},
    {"english": "under", "creole": "Sou"},
    {"english": "he is hiding under the table", "creole": "L'apé kashé li-mèmm sou latab-la"},
    {"english": "underneath", "creole": "Ennsou"},
    {"english": "on", "creole": "Sî"},
    {"english": "on top of", "creole": "Désu"},
    {"english": "near", "creole": "Pròsh"},
    {"english": "they stay nearby", "creole": "Yé rès pròsh de lamézon"},
    
    # Conjunctions
    {"english": "and", "creole": "É"},
    {"english": "or", "creole": "Ou"},
    {"english": "but", "creole": "Mé"},
    {"english": "when", "creole": "Kan"},
    {"english": "if", "creole": "Si"},
    {"english": "because", "creole": "Paske"},
    {"english": "although", "creole": "Kanmèmm"},
    {"english": "anyways", "creole": "Kamèmm"},
    
    # Common Verbs from Cajun French Glossary
    {"english": "to buy", "creole": "acheter"},
    {"english": "to help", "creole": "aider"},
    {"english": "to like", "creole": "aimer"},
    {"english": "to call", "creole": "appeler"},
    {"english": "to go", "creole": "aller"},
    {"english": "let's go", "creole": "Allons"},
    {"english": "let's dance", "creole": "Allons danser"},
    {"english": "friend", "creole": "ami"},
    {"english": "to have", "creole": "avoir"},
    {"english": "to be hungry", "creole": "avoir faim"},
    {"english": "to be thirsty", "creole": "avoir soif"},
    {"english": "to be afraid", "creole": "avoir peur de"},
    {"english": "to sit", "creole": "asseoir"},
    {"english": "to stop", "creole": "arrêter"},
    {"english": "to fix", "creole": "arranger"},
    {"english": "to lock", "creole": "barrer"},
    {"english": "to drink", "creole": "boire"},
    {"english": "to break", "creole": "briser"},
    {"english": "to burn", "creole": "brûler"},
    {"english": "to hide", "creole": "cacher"},
    {"english": "to sing", "creole": "chanter"},
    {"english": "to hunt", "creole": "chasser"},
    {"english": "to look for", "creole": "chercher"},
    {"english": "to count", "creole": "compter"},
    {"english": "to cut", "creole": "couper"},
    {"english": "to run", "creole": "courir"},
    {"english": "to believe", "creole": "croire"},
    {"english": "to dance", "creole": "danser"},
    {"english": "to say", "creole": "dire"},
    {"english": "to give", "creole": "donner"},
    {"english": "to listen", "creole": "écouter"},
    {"english": "to write", "creole": "écrire"},
    {"english": "to send", "creole": "envoyer"},
    {"english": "to be", "creole": "être"},
    {"english": "to make", "creole": "faire"},
    {"english": "to read", "creole": "lire"},
    {"english": "to put", "creole": "mettre"},
    {"english": "to die", "creole": "mourir"},
    {"english": "to open", "creole": "ouvrir"},
    {"english": "to speak", "creole": "parler"},
    {"english": "to think", "creole": "penser"},
    {"english": "to lose", "creole": "perdre"},
    {"english": "to know", "creole": "savoir"},
    {"english": "to come", "creole": "venir"},
    {"english": "to live", "creole": "vivre"},
    {"english": "to see", "creole": "voir"},
    {"english": "to want", "creole": "vouloir"},
]

def main():
    """Add all new translations to the database."""
    # Get the path to translations.json
    data_path = Path("data/translations.json")
    
    # Check if the file exists
    if not data_path.exists():
        print(f"❌ File not found: {data_path}")
        print("   Please ensure data/translations.json exists.")
        return
    
    # Load existing translations
    with open(data_path, "r", encoding="utf-8") as f:
        existing = json.load(f)
    
    print(f"📊 Existing entries: {len(existing)}")
    
    # Get existing phrases (for deduplication)
    existing_phrases = set()
    for item in existing:
        existing_phrases.add(item["english"].lower())
    
    # Add new translations that don't already exist
    added = 0
    skipped = 0
    for item in NEW_TRANSLATIONS:
        english = item["english"].lower()
        if english not in existing_phrases:
            existing.append(item)
            existing_phrases.add(english)
            added += 1
        else:
            skipped += 1
    
    # Save the updated file
    with open(data_path, "w", encoding="utf-8") as f:
        json.dump(existing, f, indent=2, ensure_ascii=False)
    
    print(f"✅ Added {added} new translations")
    print(f"⏭️  Skipped {skipped} duplicates")
    print(f"📊 Total entries: {len(existing)}")
    
    # Show a sample of what was added
    if added > 0:
        print("\n📝 Sample of new additions:")
        count = 0
        for item in NEW_TRANSLATIONS:
            if count >= 5:
                break
            if item["english"].lower() not in existing_phrases:
                print(f"   {item['english']} → {item['creole']}")
                count += 1

if __name__ == "__main__":
    main()