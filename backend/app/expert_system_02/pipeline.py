"""
ES-02 Top-level translation pipeline.
Orchestrates: ingest sign sequence → build ILR → select language →
generate translation (via LLM provider) → validate grammar → produce output.
"""
from __future__ import annotations

import uuid

from app.core.logging_config import get_logger
from app.expert_system_02.grammar_validator import validate_translation_output
from app.expert_system_02.ilr_builder import build_ilr
from app.expert_system_02.language_selector import get_locality_vocabulary_hint, resolve_target_language
from app.expert_system_02.output_generator import prepare_tts_text
from app.expert_system_02.sequence_ingestion import SequenceIngestionError, ingest_sign_sequence
from app.expert_system_02.translation_adapter import generate_translation
from app.knowledge.phrase_mappings import get_deterministic_fallback
from app.schemas.schemas import (
    IntermediateLinguisticRepresentation,
    ProviderName,
    RecognitionResult,
    TranslationResult,
    TranslationStatus,
)

logger = get_logger(__name__)


async def run_translation_pipeline(
    recognition_result: RecognitionResult,
    target_language: str,
    session_id: str,
    session_language: str | None = None,
    locality_state: str | None = None,
    locality_consent: bool = False,
) -> TranslationResult:
    translation_id = str(uuid.uuid4())

    # 1. Ingest sign sequence
    try:
        sign_ids = ingest_sign_sequence(recognition_result)
    except SequenceIngestionError as exc:
        return TranslationResult(
            translation_id=translation_id,
            status=TranslationStatus.INSUFFICIENT_INPUT,
            metadata={"error": str(exc)},
        )

    # 2. Resolve target language
    resolved_lang = resolve_target_language(
        user_selected_language=target_language,
        session_language=session_language,
        locality_hint=locality_state,
        locality_consent=locality_consent,
    )

    # 3. Build ILR
    ilr = build_ilr(sign_ids, source_confidence=recognition_result.confidence)

    # 4. Locality hint (only if consented)
    locality_hint = get_locality_vocabulary_hint(locality_state, resolved_lang, locality_consent)

    # 5. Generate translation via LLM
    raw_text, llm_confidence, provider_used = await generate_translation(
        ilr=ilr,
        target_language=resolved_lang,
        locality_hint=locality_hint,
        session_id=session_id,
    )

    # 6. If LLM unavailable, try deterministic fallback
    if raw_text is None:
        fallback_text = get_deterministic_fallback(sign_ids, resolved_lang)
        if fallback_text:
            raw_text = fallback_text
            provider_used = ProviderName.DETERMINISTIC
            llm_confidence = 0.5
        else:
            return TranslationResult(
                translation_id=translation_id,
                status=TranslationStatus.PROVIDER_UNAVAILABLE,
                ilr=ilr,
                metadata={"error": "All AI providers unavailable and no deterministic fallback found."},
            )

    # 7. Grammar validation
    grammar_ok, grammar_reason = validate_translation_output(raw_text, resolved_lang)
    if not grammar_ok:
        logger.warning("grammar_validation_failed", reason=grammar_reason, session_id=session_id)
        return TranslationResult(
            translation_id=translation_id,
            status=TranslationStatus.VALIDATION_FAILED,
            ilr=ilr,
            raw_text=raw_text,
            target_language=resolved_lang,
            confidence=llm_confidence,
            provider_used=provider_used,
            metadata={"grammar_rejection_reason": grammar_reason},
        )

    # 8. Prepare TTS output
    tts_text = prepare_tts_text(raw_text, resolved_lang)

    return TranslationResult(
        translation_id=translation_id,
        status=TranslationStatus.SUCCESS,
        ilr=ilr,
        raw_text=raw_text,
        verified_text=raw_text,       # Safety engine will independently verify before this reaches user
        tts_ready_text=tts_text,
        target_language=resolved_lang,
        confidence=llm_confidence,
        provider_used=provider_used,
        is_verified=False,            # Must pass safety engine — set True only by verifier
    )
