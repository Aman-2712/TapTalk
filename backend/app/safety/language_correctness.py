"""
Safety: language correctness validator.
Checks the target language is supported and translation text is non-empty.
"""
from __future__ import annotations

from app.core.config import get_settings
from app.schemas.schemas import TranslationResult


def validate_language_correctness(result: TranslationResult) -> tuple[bool, str | None]:
    settings = get_settings()
    supported = settings.supported_languages_list

    if result.target_language not in supported:
        return False, f"Unsupported target language: {result.target_language}"

    text = result.verified_text or result.raw_text
    if not text or not text.strip():
        return False, "Translation text is empty"

    # Minimum word count
    if len(text.split()) < 1:
        return False, "Translation has no words"

    return True, None
