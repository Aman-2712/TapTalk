"""
Safety: 5-level fallback engine.
Level 1 — Retry (handled by agent retry policy)
Level 2 — Secondary cloud model (handled by provider registry fallback chain)
Level 3 — Ollama local inference (handled by provider registry)
Level 4 — Deterministic fallback (phrase mappings)
Level 5 — Safe degradation (expose uncertainty, request confirmation or use AAC)
"""
from __future__ import annotations

from app.core.logging_config import get_logger
from app.knowledge.phrase_mappings import get_deterministic_fallback
from app.schemas.schemas import RecoveryLevel

logger = get_logger(__name__)


async def attempt_deterministic_fallback(
    sign_ids: list[str],
    target_language: str,
    session_id: str,
) -> str | None:
    """
    Level 4: attempt a validated phrase mapping.
    Returns None if no approved mapping exists for the sign sequence.
    Never invents content.
    """
    result = get_deterministic_fallback(sign_ids, target_language)
    if result:
        logger.info(
            "deterministic_fallback_used",
            session_id=session_id,
            level=RecoveryLevel.DETERMINISTIC_FALLBACK,
            language=target_language,
        )
    return result


def build_degraded_message(sign_ids: list[str], target_language: str) -> str:
    """
    Level 5: safe degradation message.
    Honestly communicates that meaning could not be established.
    """
    lang_messages = {
        "en-IN": "Communication attempt could not be understood. Please use the AAC board or repeat the signs.",
        "hi-IN": "संचार का प्रयास समझ नहीं आया। कृपया AAC बोर्ड का उपयोग करें या संकेत दोहराएं।",
        "te-IN": "కమ్యూనికేషన్ ప్రయత్నం అర్థం కాలేదు. దయచేసి AAC బోర్డు ఉపయోగించండి లేదా సంకేతాలు మళ్ళీ చేయండి.",
    }
    return lang_messages.get(target_language, lang_messages["en-IN"])
