"""
ES-02 Output generator.
Produces text and TTS-ready strings from verified translation.
"""
from __future__ import annotations


def prepare_tts_text(text: str, language_code: str) -> str:
    """
    Clean and format the translation for TTS output.
    Removes markdown, extra whitespace, and artefacts.
    """
    # Strip common artefacts
    cleaned = text.strip()
    cleaned = cleaned.replace("*", "").replace("_", "").replace("#", "")
    # Normalise whitespace
    cleaned = " ".join(cleaned.split())
    return cleaned
