"""
Independent Safety & Recovery Engine — entry point.
Operates independently of the AI agent and all LLM providers.
Remains functional even if every LLM provider fails.
"""
from __future__ import annotations

from app.core.logging_config import get_logger
from app.safety.incident_logger import log_safety_incident
from app.safety.result_verifier import verify_result
from app.schemas.schemas import RecognitionResult, TranslationResult, VerificationResult

logger = get_logger(__name__)


async def run_safety_verification(
    recognition_result: RecognitionResult | None,
    translation_result: TranslationResult,
) -> VerificationResult:
    """
    Run the full independent safety verification.
    Cannot be bypassed by the agent or LLM.
    """
    # If recognition result is absent, reject immediately
    if recognition_result is None:
        from app.schemas.schemas import VerificationVerdict
        import uuid
        result = VerificationResult(
            verification_id=str(uuid.uuid4()),
            verdict=VerificationVerdict.REJECTED,
            checks_passed=[],
            checks_failed=["recognition_present"],
            rejection_reason="No recognition result provided to safety engine",
        )
        await log_safety_incident(
            session_id=translation_result.translation_id,
            incident_type="missing_recognition",
            reason="Safety engine received translation without recognition result",
        )
        return result

    verification = verify_result(recognition=recognition_result, translation=translation_result)

    if verification.verdict.value == "REJECTED":
        await log_safety_incident(
            session_id=translation_result.translation_id,
            incident_type="result_rejected",
            reason=verification.rejection_reason or "Unknown",
            metadata={
                "checks_failed": verification.checks_failed,
                "translation_status": translation_result.status.value,
            },
        )
    elif verification.verdict.value == "NEEDS_CONFIRMATION":
        await log_safety_incident(
            session_id=translation_result.translation_id,
            incident_type="confirmation_required",
            reason=verification.rejection_reason or "Policy trigger",
        )

    logger.info(
        "safety_verification_complete",
        verdict=verification.verdict.value,
        checks_passed=verification.checks_passed,
        checks_failed=verification.checks_failed,
    )
    return verification
