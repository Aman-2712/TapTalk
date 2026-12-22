"""
ES-01 Linguistic sequence validation.
Checks the recognised sign sequence for plausibility before passing it on.
"""
from __future__ import annotations

from app.core.logging_config import get_logger
from app.expert_system_01.vocabulary_matcher import VocabularyMatch

logger = get_logger(__name__)

MIN_MATCHED_RATIO = 0.5    # at least 50% of signs must be in vocabulary


def validate_sign_sequence(matches: list[VocabularyMatch]) -> tuple[bool, str | None]:
    """
    Returns (is_valid, rejection_reason).
    """
    if not matches:
        return False, "Empty sign sequence"

    uncertain_count = sum(1 for m in matches if m.sign_id == "UNCERTAIN")
    unmatched_count = sum(1 for m in matches if not m.matched and m.sign_id != "UNCERTAIN")
    total = len(matches)

    if uncertain_count / total > 0.5:
        return False, f"Too many uncertain signs ({uncertain_count}/{total})"

    matched = sum(1 for m in matches if m.matched)
    if matched / total < MIN_MATCHED_RATIO:
        return False, f"Too few vocabulary matches ({matched}/{total})"

    return True, None
