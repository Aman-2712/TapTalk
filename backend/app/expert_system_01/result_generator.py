"""
ES-01 Recognition result generator.
Assembles the final RecognitionResult from all pipeline outputs.
"""
from __future__ import annotations

import uuid

from app.expert_system_01.confidence_assessor import ConfidenceAssessment
from app.expert_system_01.sequence_recognizer import SequenceRecognitionResult
from app.expert_system_01.vocabulary_matcher import VocabularyMatch
from app.schemas.schemas import RecognitionCandidate, RecognitionResult, RecognitionStatus


def build_recognition_result(
    sequence_result: SequenceRecognitionResult,
    vocabulary_matches: list[VocabularyMatch],
    confidence_assessment: ConfidenceAssessment,
    frame_count: int,
    model_version: str | None,
) -> RecognitionResult:
    """Assemble the final RecognitionResult. Never fabricates candidates."""

    if sequence_result.status == RecognitionStatus.MODEL_NOT_CONFIGURED:
        return RecognitionResult(
            recognition_id=str(uuid.uuid4()),
            status=RecognitionStatus.MODEL_NOT_CONFIGURED,
            candidates=[],
            best_match=None,
            confidence=0.0,
            sign_sequence=[],
            model_version=None,
            metadata={"message": "No trained ISL model weights are configured."},
        )

    # Flatten per-sign candidates into a unique list
    seen_ids: set[str] = set()
    flat_candidates: list[RecognitionCandidate] = []
    for per_sign in sequence_result.per_sign_candidates:
        for c in per_sign:
            if c.sign_id not in seen_ids:
                flat_candidates.append(c)
                seen_ids.add(c.sign_id)

    best = flat_candidates[0] if flat_candidates else None

    return RecognitionResult(
        recognition_id=str(uuid.uuid4()),
        status=confidence_assessment.status,
        candidates=flat_candidates[:10],
        best_match=best,
        confidence=confidence_assessment.overall_confidence,
        sign_sequence=sequence_result.sign_sequence,
        model_version=model_version,
        metadata={
            "frame_count": frame_count,
            "vocabulary_matched": sum(1 for m in vocabulary_matches if m.matched),
            "vocabulary_total": len(vocabulary_matches),
            "low_confidence_reason": confidence_assessment.reason,
        },
    )
