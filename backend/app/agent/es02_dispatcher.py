"""
Agent dispatcher for Expert System 02.
Only invoked after ES-01 confidence is sufficient.
"""
from __future__ import annotations

from app.core.logging_config import get_logger
from app.expert_system_02.pipeline import run_translation_pipeline
from app.schemas.schemas import RecognitionResult, TranslationResult

logger = get_logger(__name__)


async def dispatch_es02(
    recognition_result: RecognitionResult,
    target_language: str,
    session_id: str,
    session_language: str | None = None,
    locality_state: str | None = None,
    locality_consent: bool = False,
) -> TranslationResult:
    logger.info("dispatching_es02", session_id=session_id, language=target_language)
    result = await run_translation_pipeline(
        recognition_result=recognition_result,
        target_language=target_language,
        session_id=session_id,
        session_language=session_language,
        locality_state=locality_state,
        locality_consent=locality_consent,
    )
    logger.info(
        "es02_complete",
        session_id=session_id,
        status=result.status.value,
        provider=result.provider_used.value,
    )
    return result
