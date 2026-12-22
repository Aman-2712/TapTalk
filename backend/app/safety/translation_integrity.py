"""
Safety: translation integrity validator.
Checks that the translation is semantically anchored to the sign sequence.
"""
from __future__ import annotations

from app.schemas.schemas import TranslationResult, TranslationStatus


def validate_translation_integrity(result: TranslationResult) -> tuple[bool, str | None]:
    """Returns (passed, failure_reason)."""
    if result.status == TranslationStatus.SAFETY_REJECTED:
        return False, "Translation was already rejected"

    if not result.raw_text or not result.raw_text.strip():
        return False, "Translation produced empty text"

    if result.ilr is None:
        return False, "No ILR — translation cannot be anchored to source signs"

    # Reject if ILR has zero sign sequence content
    if not result.ilr.sign_sequence:
        return False, "ILR sign sequence is empty"

    # Reject if translation confidence is effectively zero
    if result.confidence < 0.01:
        return False, f"Translation confidence is negligible ({result.confidence:.3f})"

    return True, None
