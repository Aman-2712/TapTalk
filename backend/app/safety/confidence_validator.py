"""
Safety: recognition confidence validator.
LLM cannot modify these thresholds.
"""
from __future__ import annotations

from app.core.config import get_settings
from app.schemas.schemas import RecognitionResult, RecognitionStatus
from app.core.adaptive_registry import adaptive_config


def validate_recognition_confidence(result: RecognitionResult) -> tuple[bool, str | None]:
    """Returns (passed, failure_reason)."""
    settings = get_settings()
    threshold = float(adaptive_config().get("confidence", {}).get("recognition", settings.safety_min_confidence))

    if result.status == RecognitionStatus.MODEL_NOT_CONFIGURED:
        return False, "Recognition model not configured"

    if result.confidence < threshold:
        return False, (
            f"Confidence {result.confidence:.3f} is below safety minimum {threshold:.3f}"
        )

    if result.best_match is None:
        return False, "No best-match candidate produced"

    return True, None
