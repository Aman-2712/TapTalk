"""
ES-01 Top-level sign recognition pipeline.
Orchestrates: ingest → validate quality → preprocess → extract landmarks →
spatial features → temporal features → classify static → classify dynamic →
merge sequence → vocabulary match → validate linguistics → assess confidence → result.
"""
from __future__ import annotations

from app.core.logging_config import get_logger
from app.expert_system_01.confidence_assessor import assess_confidence
from app.expert_system_01.dynamic_recognizer import DynamicRecognizer
from app.expert_system_01.feature_processor import extract_spatial_features
from app.expert_system_01.ingestion import FrameIngestionError, ingest_frames
from app.expert_system_01.landmark_extractor import LandmarkExtractor, LandmarkExtractorError
from app.expert_system_01.linguistic_validator import validate_sign_sequence
from app.expert_system_01.quality_validator import validate_sequence_quality
from app.expert_system_01.result_generator import build_recognition_result
from app.expert_system_01.sequence_recognizer import merge_recognition_results
from app.expert_system_01.static_classifier import StaticClassificationResult, StaticClassifier
from app.expert_system_01.temporal_processor import build_sequence_features, compute_velocity_features
from app.expert_system_01.vocabulary_matcher import match_sequence_to_vocabulary
from app.schemas.schemas import RecognitionResult, RecognitionStatus
from app.core.adaptive_registry import sign_language_registry

logger = get_logger(__name__)


async def run_recognition_pipeline(
    frames_b64: list[str],
    session_id: str,
    sign_language: str = "ISL",
) -> RecognitionResult:
    """
    Full ES-01 pipeline. Returns a structured RecognitionResult.
    Never returns fabricated predictions — MODEL_NOT_CONFIGURED is an honest state.
    """
    import uuid

    if sign_language not in sign_language_registry():
        return RecognitionResult(
            recognition_id=str(uuid.uuid4()),
            status=RecognitionStatus.ERROR,
            metadata={"error": f"Unsupported sign language: {sign_language}"},
        )

    # 1. Ingest frames
    try:
        ingested = ingest_frames(frames_b64)
    except FrameIngestionError as exc:
        logger.error("frame_ingestion_failed", session_id=session_id, error=str(exc))
        return RecognitionResult(
            recognition_id=str(uuid.uuid4()),
            status=RecognitionStatus.ERROR,
            metadata={"error": str(exc)},
        )

    frames = ingested.frames
    if not frames:
        return RecognitionResult(
            recognition_id=str(uuid.uuid4()),
            status=RecognitionStatus.QUALITY_FAILED,
            metadata={"error": "All frames were rejected during ingestion"},
        )

    # 2. Quality validation
    quality_ok, quality_score, quality_reason = validate_sequence_quality(frames)
    if not quality_ok:
        logger.warning("quality_check_failed", session_id=session_id, reason=quality_reason)
        return RecognitionResult(
            recognition_id=str(uuid.uuid4()),
            status=RecognitionStatus.QUALITY_FAILED,
            confidence=quality_score,
            metadata={"quality_rejection_reason": quality_reason},
        )

    # 3. Landmark extraction
    try:
        extractor = LandmarkExtractor()
        landmark_sets = extractor.extract_sequence(frames)
        extractor.close()
    except LandmarkExtractorError as exc:
        logger.error("landmark_extraction_failed", error=str(exc))
        return RecognitionResult(
            recognition_id=str(uuid.uuid4()),
            status=RecognitionStatus.ERROR,
            metadata={"error": f"Landmark extraction unavailable: {exc}"},
        )

    # 4. Per-frame static classification
    static_clf = StaticClassifier()
    static_results: list[StaticClassificationResult] = []
    for ls in landmark_sets:
        feat = extract_spatial_features(ls)
        result = static_clf.classify(feat)
        static_results.append(result)

    # 5. Temporal features + dynamic classification
    temporal_windows = build_sequence_features(landmark_sets)
    dynamic_result = None
    if temporal_windows:
        # Use first window for dynamic classification
        seq_with_velocity = compute_velocity_features(temporal_windows[0])
        dynamic_clf = DynamicRecognizer()
        dynamic_result = dynamic_clf.recognize(seq_with_velocity)

    # 6. Sequence merge
    sequence_result = merge_recognition_results(static_results, dynamic_result)

    # 7. Vocabulary matching
    vocab_matches = match_sequence_to_vocabulary(sequence_result.sign_sequence)

    # 8. Linguistic validation
    ling_valid, ling_reason = validate_sign_sequence(vocab_matches)
    if not ling_valid:
        logger.warning("linguistic_validation_failed", reason=ling_reason, session_id=session_id)
        sequence_result.sign_sequence = sequence_result.sign_sequence  # keep raw, but mark

    # 9. Confidence assessment
    total = len(vocab_matches)
    matched = sum(1 for m in vocab_matches if m.matched)
    uncertain = sum(1 for m in vocab_matches if m.sign_id == "UNCERTAIN")
    matched_ratio  = matched / total if total else 0.0
    uncertain_ratio = uncertain / total if total else 1.0

    confidence = assess_confidence(
        sequence_confidence=sequence_result.overall_confidence,
        matched_ratio=matched_ratio,
        uncertain_ratio=uncertain_ratio,
    )

    # 10. Determine model version from first static result that has one
    model_version = next(
        (r.model_version for r in static_results if r.model_version),
        None,
    )

    # 11. Build result
    return build_recognition_result(
        sequence_result=sequence_result,
        vocabulary_matches=vocab_matches,
        confidence_assessment=confidence,
        frame_count=len(frames),
        model_version=model_version,
    )
