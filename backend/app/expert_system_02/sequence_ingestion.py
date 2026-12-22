"""
ES-02 Sign sequence ingestion.
Accepts structured sign sequences from ES-01, not raw video or unverified text.
"""
from __future__ import annotations

from app.schemas.schemas import RecognitionResult, RecognitionStatus


class SequenceIngestionError(Exception):
    pass


def ingest_sign_sequence(recognition_result: RecognitionResult) -> list[str]:
    """
    Extract the sign sequence from a RecognitionResult.
    Raises if the result is not in a usable state for translation.
    """
    if recognition_result.status == RecognitionStatus.MODEL_NOT_CONFIGURED:
        raise SequenceIngestionError(
            "Cannot translate: sign recognition model is not configured."
        )
    if recognition_result.status == RecognitionStatus.LOW_CONFIDENCE:
        raise SequenceIngestionError(
            f"Cannot translate: recognition confidence too low "
            f"({recognition_result.confidence:.2f}). "
            "Please retry with better lighting and clearer signs."
        )
    if recognition_result.status not in (RecognitionStatus.SUCCESS,):
        raise SequenceIngestionError(
            f"Cannot translate: recognition status is {recognition_result.status.value}"
        )

    signs = [s for s in recognition_result.sign_sequence if s and s != "UNCERTAIN"]
    if not signs:
        raise SequenceIngestionError("No confident signs in the recognised sequence.")

    return signs
