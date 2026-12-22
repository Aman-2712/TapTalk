"""
ISL vocabulary store.
Provides a dictionary mapping sign_id → entry for the vocabulary matcher.

This is a seed vocabulary — a real deployment requires a comprehensive,
professionally annotated ISL dictionary loaded from the database.
"""
from __future__ import annotations

# Seed vocabulary — illustrative entries only.
# Real vocabulary must be sourced from the database (sign_vocabulary table),
# verified by ISL experts, and loaded at startup.
_ISL_VOCAB: dict[str, dict] = {
    # Greetings
    "HELLO":    {"label_en": "hello",        "label_hi": "नमस्ते",   "label_te": "హలో",      "category": "greeting"},
    "THANK_YOU":{"label_en": "thank you",    "label_hi": "धन्यवाद",  "label_te": "ధన్యవాదాలు","category": "greeting"},
    "SORRY":    {"label_en": "sorry",        "label_hi": "माफ़ करना", "label_te": "క్షమించండి", "category": "greeting"},

    # Basic needs
    "WATER":    {"label_en": "water",        "label_hi": "पानी",     "label_te": "నీళ్ళు",    "category": "basic_need"},
    "FOOD":     {"label_en": "food",         "label_hi": "खाना",     "label_te": "ఆహారం",    "category": "basic_need"},
    "MEDICINE": {"label_en": "medicine",     "label_hi": "दवाई",     "label_te": "మందు",     "category": "basic_need"},
    "TOILET":   {"label_en": "toilet",       "label_hi": "शौचालय",   "label_te": "టాయిలెట్", "category": "basic_need"},
    "PAIN":     {"label_en": "pain",         "label_hi": "दर्द",     "label_te": "నొప్పి",   "category": "basic_need"},
    "HELP":     {"label_en": "help",         "label_hi": "मदद",      "label_te": "సహాయం",    "category": "emergency"},
    "EMERGENCY":{"label_en": "emergency",    "label_hi": "आपातकाल",  "label_te": "అత్యవసరం", "category": "emergency"},
    "HOSPITAL": {"label_en": "hospital",     "label_hi": "अस्पताल",  "label_te": "ఆస్పత్రి", "category": "emergency"},

    # Pronouns / grammar
    "I":        {"label_en": "I",            "label_hi": "मैं",      "label_te": "నేను",     "category": "pronoun"},
    "YOU":      {"label_en": "you",          "label_hi": "तुम",      "label_te": "నువ్వు",   "category": "pronoun"},
    "WANT":     {"label_en": "want",         "label_hi": "चाहना",    "label_te": "కావాలి",   "category": "verb"},
    "NOT":      {"label_en": "not",          "label_hi": "नहीं",     "label_te": "కాదు",     "category": "negation"},
    "YES":      {"label_en": "yes",          "label_hi": "हाँ",      "label_te": "అవును",    "category": "affirmation"},
    "NO":       {"label_en": "no",           "label_hi": "नहीं",     "label_te": "లేదు",     "category": "negation"},

    # Time markers
    "PAST":     {"label_en": "past",         "label_hi": "पहले",     "label_te": "గతంలో",    "category": "time"},
    "FUTURE":   {"label_en": "future",       "label_hi": "भविष्य",   "label_te": "భవిష్యత్తు","category": "time"},
    "NOW":      {"label_en": "now",          "label_hi": "अभी",      "label_te": "ఇప్పుడు",  "category": "time"},

    # Question words
    "WHAT":     {"label_en": "what",         "label_hi": "क्या",     "label_te": "ఏమిటి",    "category": "question"},
    "WHERE":    {"label_en": "where",        "label_hi": "कहाँ",     "label_te": "ఎక్కడ",    "category": "question"},
    "WHO":      {"label_en": "who",          "label_hi": "कौन",      "label_te": "ఎవరు",     "category": "question"},
}


def get_isl_vocabulary() -> dict[str, dict]:
    """
    Returns the active ISL vocabulary dictionary.
    In production this would query the database sign_vocabulary table.
    """
    return _ISL_VOCAB


def get_sign_labels(sign_id: str, language_code: str = "en-IN") -> str | None:
    entry = _ISL_VOCAB.get(sign_id)
    if not entry:
        return None
    lang_key = {
        "en-IN": "label_en",
        "hi-IN": "label_hi",
        "te-IN": "label_te",
    }.get(language_code, "label_en")
    return entry.get(lang_key) or entry.get("label_en")
