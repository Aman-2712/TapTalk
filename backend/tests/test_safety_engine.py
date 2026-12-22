"""
Tests for the Independent Safety & Recovery Engine.
"""
from __future__ import annotations

import pytest

from app.schemas.schemas import (
    IntermediateLinguisticRepresentation,
    RecognitionCandidate,
    RecognitionResult,
    RecognitionStatus,
    TranslationResult,
    TranslationStatus,
    VerificationVerdict,
)


def _make_good_recognition() -> RecognitionResult:
    """Test fixture — not representative of real ISL accuracy."""
    return RecognitionResult(
        recognition_id="safe-rec-001",
        status=RecognitionStatus.SUCCESS,
        candidates=[RecognitionCandidate(sign_id="WATER", label="water", confidence=0.92)],
        best_match=RecognitionCandidate(sign_id="WATER", label="water", confidence=0.92),
        confidence=0.92,
        sign_sequence=["WATER"],
    )


def _make_good_translation() -> TranslationResult:
    """Test fixture."""
    return TranslationResult(
        translation_id="safe-trans-001",
        status=TranslationStatus.SUCCESS,
        ilr=IntermediateLinguisticRepresentation(
            sign_sequence=["WATER"],
            source_confidence=0.92,
        ),
        raw_text="I want water.",
        verified_text="I want water.",
        tts_ready_text="I want water.",
        target_language="en-IN",
        confidence=0.85,
        is_verified=False,
    )


def test_safety_approves_valid_result():
    from app.safety.result_verifier import verify_result
    rec = _make_good_recognition()
    trans = _make_good_translation()
    result = verify_result(rec, trans)
    assert result.verdict == VerificationVerdict.APPROVED


def test_safety_rejects_low_confidence():
    from app.safety.result_verifier import verify_result
    rec = RecognitionResult(
        recognition_id="x",
        status=RecognitionStatus.SUCCESS,
        confidence=0.2,   # below safety minimum
        sign_sequence=["WATER"],
        best_match=RecognitionCandidate(sign_id="WATER", label="water", confidence=0.2),
    )
    trans = _make_good_translation()
    result = verify_result(rec, trans)
    assert result.verdict == VerificationVerdict.REJECTED
    assert "confidence" in result.checks_failed


def test_safety_rejects_empty_translation():
    from app.safety.result_verifier import verify_result
    rec = _make_good_recognition()
    trans = TranslationResult(
        translation_id="x",
        status=TranslationStatus.SUCCESS,
        ilr=IntermediateLinguisticRepresentation(sign_sequence=["WATER"], source_confidence=0.9),
        raw_text="",   # empty
        target_language="en-IN",
        confidence=0.8,
    )
    result = verify_result(rec, trans)
    assert result.verdict == VerificationVerdict.REJECTED


def test_safety_requires_confirmation_for_emergency():
    from app.safety.result_verifier import verify_result
    rec = RecognitionResult(
        recognition_id="x",
        status=RecognitionStatus.SUCCESS,
        confidence=0.9,
        sign_sequence=["HELP"],
        best_match=RecognitionCandidate(sign_id="HELP", label="help", confidence=0.9),
    )
    trans = TranslationResult(
        translation_id="x",
        status=TranslationStatus.SUCCESS,
        ilr=IntermediateLinguisticRepresentation(sign_sequence=["HELP"], source_confidence=0.9),
        raw_text="Please help me.",
        verified_text="Please help me.",
        target_language="en-IN",
        confidence=0.9,
    )
    result = verify_result(rec, trans)
    assert result.verdict == VerificationVerdict.NEEDS_CONFIRMATION


def test_safety_rejects_invented_signs():
    """Safety engine must catch signs in ILR that weren't in recognition output."""
    from app.safety.result_verifier import verify_result
    rec = RecognitionResult(
        recognition_id="x",
        status=RecognitionStatus.SUCCESS,
        confidence=0.9,
        sign_sequence=["WATER"],
        best_match=RecognitionCandidate(sign_id="WATER", label="water", confidence=0.9),
    )
    trans = TranslationResult(
        translation_id="x",
        status=TranslationStatus.SUCCESS,
        ilr=IntermediateLinguisticRepresentation(
            sign_sequence=["WATER", "FOOD", "MEDICINE"],   # FOOD and MEDICINE not in rec
            source_confidence=0.9,
        ),
        raw_text="I want water, food, and medicine.",
        target_language="en-IN",
        confidence=0.8,
    )
    result = verify_result(rec, trans)
    assert result.verdict == VerificationVerdict.REJECTED
    assert "sequence_consistency" in result.checks_failed


def test_llm_cannot_modify_safety_threshold():
    """
    Safety thresholds come from Settings, not from any LLM output.
    This test verifies the threshold is read from config, not injected.
    """
    from app.safety.confidence_validator import validate_recognition_confidence
    from app.core.config import get_settings
    settings = get_settings()
    threshold = settings.safety_min_confidence

    low_rec = RecognitionResult(
        recognition_id="x",
        status=RecognitionStatus.SUCCESS,
        confidence=threshold - 0.01,
        sign_sequence=["X"],
        best_match=RecognitionCandidate(sign_id="X", label="X", confidence=threshold - 0.01),
    )
    passed, reason = validate_recognition_confidence(low_rec)
    assert not passed
    assert "below safety minimum" in reason
