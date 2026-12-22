"""
ES-01 Confidence assessment.
Produces a final per-sequence confidence score and decision.
"""
from __future__ import annotations

from dataclasses import dataclass

from app.core.config import get_settings
from app.schemas.schemas import RecognitionStatus


@dataclass
class ConfidenceAssessment:
    overall_confidence: float
    status: RecognitionStatus
    reason: str | None = None


def assess_confidence(
    sequence_confidence: float,
    matched_ratio: float,
    uncertain_ratio: float,
) -> ConfidenceAssessment:
    settings = get_settings()
    threshold = settings.recognition_confidence_threshold

    # Penalise for uncertain and unmatched signs
    adjusted = sequence_confidence * matched_ratio * (1.0 - uncertain_ratio * 0.5)
    adjusted = max(0.0, min(1.0, adjusted))

    if adjusted >= threshold:
        return ConfidenceAssessment(overall_confidence=adjusted, status=RecognitionStatus.SUCCESS)
    else:
        return ConfidenceAssessment(
            overall_confidence=adjusted,
            status=RecognitionStatus.LOW_CONFIDENCE,
            reason=f"Adjusted confidence {adjusted:.2f} < threshold {threshold:.2f}",
        )
