"""
Safety: sequence consistency validator.
Checks that the ILR sign sequence is consistent with the recognition result.
"""
from __future__ import annotations

from app.schemas.schemas import RecognitionResult, TranslationResult


def validate_sequence_consistency(
    recognition: RecognitionResult,
    translation: TranslationResult,
) -> tuple[bool, str | None]:
    """Returns (passed, failure_reason)."""
    if translation.ilr is None:
        return False, "No ILR to compare against recognition"

    rec_signs = set(recognition.sign_sequence)
    ilr_signs = set(translation.ilr.sign_sequence)

    if not ilr_signs.issubset(rec_signs | {"UNCERTAIN"}):
        invented = ilr_signs - rec_signs - {"UNCERTAIN"}
        return False, (
            f"ILR contains signs not present in recognition output: {invented}"
        )

    return True, None
