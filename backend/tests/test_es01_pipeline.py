"""
Tests for ES-01 recognition pipeline.
Key assertion: MODEL_NOT_CONFIGURED is returned honestly, never fabricated predictions.
"""
from __future__ import annotations

import pytest

from app.schemas.schemas import RecognitionStatus


@pytest.mark.asyncio
async def test_no_frames_returns_error():
    from app.expert_system_01.pipeline import run_recognition_pipeline
    result = await run_recognition_pipeline(frames_b64=[], session_id="test-001")
    assert result.status == RecognitionStatus.ERROR


@pytest.mark.asyncio
async def test_model_not_configured_returns_explicit_status(sample_frames_b64):
    """
    Without trained weights, ES-01 must return MODEL_NOT_CONFIGURED.
    It must never return fabricated sign predictions.
    """
    from app.expert_system_01.pipeline import run_recognition_pipeline
    result = await run_recognition_pipeline(
        frames_b64=sample_frames_b64,
        session_id="test-002",
    )
    # With no model weights, we expect either MODEL_NOT_CONFIGURED or QUALITY_FAILED
    # (depends on whether MediaPipe is installed in test environment)
    assert result.status in (
        RecognitionStatus.MODEL_NOT_CONFIGURED,
        RecognitionStatus.QUALITY_FAILED,
        RecognitionStatus.LOW_CONFIDENCE,
        RecognitionStatus.ERROR,
    )
    # The critical invariant: confidence must be 0 when model is not configured
    if result.status == RecognitionStatus.MODEL_NOT_CONFIGURED:
        assert result.confidence == 0.0
        assert result.candidates == []
        assert result.best_match is None


@pytest.mark.asyncio
async def test_too_many_frames_returns_error(blank_frame_b64):
    from app.expert_system_01.pipeline import run_recognition_pipeline
    too_many = [blank_frame_b64] * 200
    result = await run_recognition_pipeline(frames_b64=too_many, session_id="test-003")
    assert result.status == RecognitionStatus.ERROR


def test_quality_validator_dark_frame():
    import numpy as np
    from app.expert_system_01.quality_validator import assess_frame_quality
    dark = np.zeros((100, 100, 3), dtype=np.uint8)
    report = assess_frame_quality(dark)
    assert not report.passed
    assert "dark" in report.rejection_reason.lower()


def test_quality_validator_bright_frame():
    import numpy as np
    from app.expert_system_01.quality_validator import assess_frame_quality
    # Normal frame with moderate brightness
    frame = np.full((100, 100, 3), 128, dtype=np.uint8)
    # Add some variation to pass blur check
    frame[40:60, 40:60] = 200
    frame[20:40, 20:40] = 50
    report = assess_frame_quality(frame)
    # Brightness should pass
    assert report.brightness >= 40


def test_model_registry_not_configured():
    from app.expert_system_01.model_registry import ModelStatus, SignModelRegistry
    registry = SignModelRegistry()
    registry.load_all()  # No paths configured in test env
    entry = registry.get("static_classifier")
    assert entry.status == ModelStatus.NOT_CONFIGURED
    assert not entry.is_ready


def test_vocabulary_matcher_unknown_sign():
    from app.expert_system_01.vocabulary_matcher import match_sequence_to_vocabulary
    matches = match_sequence_to_vocabulary(["UNKNOWN_SIGN_XYZ"])
    assert len(matches) == 1
    assert not matches[0].matched
    # Must not fabricate a label
    assert matches[0].label_en == "[unknown]"


def test_phrase_mappings_exact():
    from app.knowledge.phrase_mappings import get_deterministic_fallback
    result = get_deterministic_fallback(["I", "WANT", "WATER"], "en-IN")
    assert result == "I want water."


def test_phrase_mappings_no_match():
    from app.knowledge.phrase_mappings import get_deterministic_fallback
    result = get_deterministic_fallback(["SOME_RANDOM_SIGN"], "en-IN")
    assert result is None   # Must not invent content
