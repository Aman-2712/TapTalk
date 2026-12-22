"""
ES-01 Continuous sequence recognizer.
Combines static and dynamic recognizer outputs across a full sign sequence.
Applies a simple voting / confidence-weighted merge to produce a final sign list.
"""
from __future__ import annotations

from dataclasses import dataclass, field

from app.core.logging_config import get_logger
from app.expert_system_01.dynamic_recognizer import DynamicRecognitionResult
from app.expert_system_01.static_classifier import StaticClassificationResult
from app.schemas.schemas import RecognitionCandidate, RecognitionStatus

logger = get_logger(__name__)


@dataclass
class SequenceRecognitionResult:
    status: RecognitionStatus
    sign_sequence: list[str] = field(default_factory=list)
    per_sign_candidates: list[list[RecognitionCandidate]] = field(default_factory=list)
    overall_confidence: float = 0.0


def merge_recognition_results(
    static_results: list[StaticClassificationResult],
    dynamic_result: DynamicRecognitionResult | None,
    min_confidence: float = 0.60,
) -> SequenceRecognitionResult:
    """
    Merge per-frame static results and optional dynamic result into a sequence.

    Strategy:
    - If dynamic result is available and confident, weight it at 0.6, static average at 0.4.
    - Otherwise rely on static results alone.
    - Signs with confidence below min_confidence are marked as uncertain rather than
      substituted with a dictionary guess.
    """
    if not static_results:
        return SequenceRecognitionResult(status=RecognitionStatus.INSUFFICIENT_FRAMES)

    # Check if any model was not configured
    not_configured = [r for r in static_results if r.status == RecognitionStatus.MODEL_NOT_CONFIGURED]
    if len(not_configured) == len(static_results):
        return SequenceRecognitionResult(status=RecognitionStatus.MODEL_NOT_CONFIGURED)

    # Collect per-frame best static candidates
    sign_sequence: list[str] = []
    per_sign_candidates: list[list[RecognitionCandidate]] = []
    confidences: list[float] = []

    for static_res in static_results:
        if static_res.status != RecognitionStatus.SUCCESS:
            continue
        if static_res.best_match and static_res.top_confidence >= min_confidence:
            sign_sequence.append(static_res.best_match.sign_id)
            per_sign_candidates.append(static_res.candidates)
            confidences.append(static_res.top_confidence)
        else:
            sign_sequence.append("UNCERTAIN")
            per_sign_candidates.append(static_res.candidates)
            confidences.append(static_res.top_confidence)

    # Blend dynamic result if available
    if dynamic_result and dynamic_result.status == RecognitionStatus.SUCCESS and dynamic_result.best_match:
        dynamic_weight = 0.6
        static_weight  = 0.4
        # Override the last sign with the dynamic prediction when it is more confident
        if dynamic_result.top_confidence >= min_confidence:
            # Replace the last N signs with the single dynamic label
            sign_sequence = [dynamic_result.best_match.sign_id]
            per_sign_candidates = [[dynamic_result.best_match]]
            avg_static = sum(confidences) / len(confidences) if confidences else 0.0
            blended = dynamic_weight * dynamic_result.top_confidence + static_weight * avg_static
            confidences = [blended]

    overall_confidence = sum(confidences) / len(confidences) if confidences else 0.0

    # Dedup consecutive repeated signs (common artefact of frame-wise classification)
    deduped: list[str] = []
    for s in sign_sequence:
        if not deduped or s != deduped[-1]:
            deduped.append(s)

    return SequenceRecognitionResult(
        status=RecognitionStatus.SUCCESS,
        sign_sequence=deduped,
        per_sign_candidates=per_sign_candidates,
        overall_confidence=overall_confidence,
    )
