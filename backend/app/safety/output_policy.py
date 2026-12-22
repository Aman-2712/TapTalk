"""
Safety: output policy engine.
Applies configured policies before a result is approved.
"""
from __future__ import annotations

from app.core.logging_config import get_logger
from app.schemas.schemas import TranslationResult

logger = get_logger(__name__)

# Signs or phrases that must trigger confirmation regardless of confidence
CONFIRMATION_TRIGGERS = {
    "EMERGENCY", "PAIN", "HELP", "DANGER", "HOSPITAL", "MEDICINE",
}


def apply_output_policy(translation: TranslationResult) -> tuple[str, str | None]:
    """
    Returns ("APPROVED" | "NEEDS_CONFIRMATION" | "REJECTED", reason).
    """
    if translation.ilr:
        for sign in translation.ilr.sign_sequence:
            if sign.upper() in CONFIRMATION_TRIGGERS:
                return "NEEDS_CONFIRMATION", (
                    f"Sign '{sign}' requires user confirmation due to safety policy"
                )

    return "APPROVED", None
