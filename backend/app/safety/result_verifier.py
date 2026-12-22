"""
Safety: independent result verifier.
Runs all checks and returns a VerificationResult.
Cannot be overridden by the LLM.
"""
from __future__ import annotations

import uuid

from app.safety.confidence_validator import validate_recognition_confidence
from app.safety.language_correctness import validate_language_correctness
from app.safety.output_policy import apply_output_policy
from app.safety.sequence_consistency import validate_sequence_consistency
from app.safety.translation_integrity import validate_translation_integrity
from app.schemas.schemas import RecognitionResult, TranslationResult, VerificationResult, VerificationVerdict


def verify_result(
    recognition: RecognitionResult,
    translation: TranslationResult,
) -> VerificationResult:
    """
    Run all safety checks. Returns VerificationResult.
    APPROVED only when every check passes and policy allows.
    """
    checks_passed: list[str] = []
    checks_failed: list[str] = []
    rejection_reason: str | None = None

    # Run each check
    checks = [
        ("confidence", lambda: validate_recognition_confidence(recognition)),
        ("translation_integrity", lambda: validate_translation_integrity(translation)),
        ("sequence_consistency", lambda: validate_sequence_consistency(recognition, translation)),
        ("language_correctness", lambda: validate_language_correctness(translation)),
    ]

    for check_name, check_fn in checks:
        passed, reason = check_fn()
        if passed:
            checks_passed.append(check_name)
        else:
            checks_failed.append(check_name)
            if rejection_reason is None:
                rejection_reason = f"{check_name}: {reason}"

    if checks_failed:
        return VerificationResult(
            verification_id=str(uuid.uuid4()),
            verdict=VerificationVerdict.REJECTED,
            checks_passed=checks_passed,
            checks_failed=checks_failed,
            rejection_reason=rejection_reason,
            confidence_after_verification=0.0,
        )

    # All structural checks passed — apply output policy
    policy_verdict, policy_reason = apply_output_policy(translation)

    if policy_verdict == "NEEDS_CONFIRMATION":
        return VerificationResult(
            verification_id=str(uuid.uuid4()),
            verdict=VerificationVerdict.NEEDS_CONFIRMATION,
            checks_passed=checks_passed,
            checks_failed=[],
            rejection_reason=policy_reason,
            confidence_after_verification=translation.confidence,
        )

    return VerificationResult(
        verification_id=str(uuid.uuid4()),
        verdict=VerificationVerdict.APPROVED,
        checks_passed=checks_passed + ["output_policy"],
        checks_failed=[],
        confidence_after_verification=translation.confidence,
    )
