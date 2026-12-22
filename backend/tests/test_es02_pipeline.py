"""
Tests for ES-02 translation pipeline.
"""
from __future__ import annotations

import pytest

from app.schemas.schemas import (
    RecognitionCandidate,
    RecognitionResult,
    RecognitionStatus,
    TranslationStatus,
)


def _mock_recognition(signs: list[str], confidence: float = 0.9) -> RecognitionResult:
    """Test fixture — represents a mock recognition result, NOT real ISL accuracy."""
    return RecognitionResult(
        recognition_id="mock-rec-001",
        status=RecognitionStatus.SUCCESS,
        candidates=[RecognitionCandidate(sign_id=s, label=s, confidence=confidence) for s in signs],
        best_match=RecognitionCandidate(sign_id=signs[0], label=signs[0], confidence=confidence) if signs else None,
        confidence=confidence,
        sign_sequence=signs,
    )


def test_ilr_builder_basic():
    from app.expert_system_02.ilr_builder import build_ilr
    ilr = build_ilr(["I", "WANT", "WATER"], source_confidence=0.9)
    assert "I" in ilr.sign_sequence
    assert ilr.source_confidence == 0.9
    assert ilr.polarity == "affirmative"


def test_ilr_builder_negation():
    from app.expert_system_02.ilr_builder import build_ilr
    ilr = build_ilr(["I", "WANT", "NOT", "FOOD"], source_confidence=0.85)
    assert ilr.polarity == "negative"


def test_ilr_builder_question():
    from app.expert_system_02.ilr_builder import build_ilr
    ilr = build_ilr(["WHAT", "YOU", "WANT"], source_confidence=0.8)
    assert ilr.modality == "question"


def test_language_selector_user_preference_wins():
    from app.expert_system_02.language_selector import resolve_target_language
    # User selected te-IN; locality says hi-IN — user wins
    lang = resolve_target_language(
        user_selected_language="te-IN",
        session_language="hi-IN",
        locality_hint="Maharashtra",
        locality_consent=True,
    )
    assert lang == "te-IN"


def test_language_selector_no_locality_override():
    """Locality must NOT determine language when locality_consent is False."""
    from app.expert_system_02.language_selector import get_locality_vocabulary_hint
    hint = get_locality_vocabulary_hint("Maharashtra", "hi-IN", locality_consent=False)
    assert hint is None


def test_language_selector_locality_hint_with_consent():
    from app.expert_system_02.language_selector import get_locality_vocabulary_hint
    hint = get_locality_vocabulary_hint("Maharashtra", "hi-IN", locality_consent=True)
    assert hint is not None
    assert "Maharashtra" in hint


def test_sequence_ingestion_low_confidence():
    from app.expert_system_02.sequence_ingestion import SequenceIngestionError, ingest_sign_sequence
    low_conf_result = RecognitionResult(
        recognition_id="x",
        status=RecognitionStatus.LOW_CONFIDENCE,
        confidence=0.3,
        sign_sequence=["WATER"],
    )
    with pytest.raises(SequenceIngestionError, match="too low"):
        ingest_sign_sequence(low_conf_result)


def test_sequence_ingestion_model_not_configured():
    from app.expert_system_02.sequence_ingestion import SequenceIngestionError, ingest_sign_sequence
    result = RecognitionResult(
        recognition_id="x",
        status=RecognitionStatus.MODEL_NOT_CONFIGURED,
        confidence=0.0,
        sign_sequence=[],
    )
    with pytest.raises(SequenceIngestionError, match="not configured"):
        ingest_sign_sequence(result)


def test_grammar_validator_empty():
    from app.expert_system_02.grammar_validator import validate_translation_output
    ok, reason = validate_translation_output("", "en-IN")
    assert not ok


def test_grammar_validator_hallucination():
    from app.expert_system_02.grammar_validator import validate_translation_output
    ok, reason = validate_translation_output('{"translated_text": "hello"}', "en-IN")
    assert not ok
    assert "artefact" in reason


def test_grammar_validator_valid():
    from app.expert_system_02.grammar_validator import validate_translation_output
    ok, reason = validate_translation_output("I want water.", "en-IN")
    assert ok
    assert reason is None


@pytest.mark.asyncio
async def test_translation_pipeline_no_provider(monkeypatch):
    """When no AI provider is available, pipeline should use deterministic fallback."""
    async def mock_generate(*args, **kwargs):
        from app.schemas.schemas import ProviderName
        return None, 0.0, ProviderName.NONE

    monkeypatch.setattr(
        "app.expert_system_02.translation_adapter.generate_translation",
        mock_generate,
    )

    from app.expert_system_02.pipeline import run_translation_pipeline
    rec = _mock_recognition(["I", "WANT", "WATER"])
    result = await run_translation_pipeline(
        recognition_result=rec,
        target_language="en-IN",
        session_id="test-es02-001",
    )
    # Should use deterministic fallback
    assert result.status == TranslationStatus.SUCCESS
    assert result.raw_text == "I want water."
