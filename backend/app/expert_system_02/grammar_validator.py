"""
ES-02 Grammar and translation validator.
Basic structural checks before the safety engine runs its full validation.
"""
from __future__ import annotations

from app.core.logging_config import get_logger

logger = get_logger(__name__)

MIN_WORD_COUNT = 1
MAX_WORD_COUNT = 100


def validate_translation_output(text: str | None, language_code: str) -> tuple[bool, str | None]:
    """
    Returns (is_valid, rejection_reason).
    """
    if not text or not text.strip():
        return False, "Empty translation output"

    word_count = len(text.split())
    if word_count < MIN_WORD_COUNT:
        return False, f"Translation too short ({word_count} words)"
    if word_count > MAX_WORD_COUNT:
        return False, f"Translation suspiciously long ({word_count} words)"

    # Check for obvious hallucination markers
    hallucination_markers = ["[", "{", "```", "translated_text", "confidence"]
    for marker in hallucination_markers:
        if marker in text:
            return False, f"Translation contains structural artefact: {marker!r}"

    return True, None
