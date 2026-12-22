"""
Agent dispatcher for Expert System 01.
"""
from __future__ import annotations

from app.core.logging_config import get_logger
from app.expert_system_01.pipeline import run_recognition_pipeline
from app.schemas.schemas import RecognitionResult

logger = get_logger(__name__)


async def dispatch_es01(frames_b64: list[str], session_id: str) -> RecognitionResult:
    logger.info("dispatching_es01", session_id=session_id, frame_count=len(frames_b64))
    result = await run_recognition_pipeline(frames_b64=frames_b64, session_id=session_id)
    logger.info(
        "es01_complete",
        session_id=session_id,
        status=result.status.value,
        confidence=result.confidence,
    )
    return result
