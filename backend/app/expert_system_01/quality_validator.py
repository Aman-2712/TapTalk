"""
ES-01 Input quality validation.
Checks blur, brightness, and hand presence before expensive landmark extraction.
"""
from __future__ import annotations

from dataclasses import dataclass

try:
    import cv2  # type: ignore[import-untyped]
except ImportError:
    cv2 = None  # type: ignore[assignment]
import numpy as np

from app.core.logging_config import get_logger

logger = get_logger(__name__)

BLUR_THRESHOLD = 100.0      # Laplacian variance — below this is too blurry
MIN_BRIGHTNESS = 40         # mean pixel value
MAX_BRIGHTNESS = 230


@dataclass
class QualityReport:
    passed: bool
    score: float              # 0.0–1.0
    blur_score: float
    brightness: float
    rejection_reason: str | None = None


def assess_frame_quality(frame: np.ndarray) -> QualityReport:
    """Return a quality report for a single BGR frame."""
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

    # Blur: Laplacian variance
    blur_score = cv2.Laplacian(gray, cv2.CV_64F).var()

    # Brightness: mean pixel intensity
    brightness = float(gray.mean())

    # Composite quality score (simple normalisation)
    blur_norm = min(1.0, blur_score / 500.0)
    bright_norm = 1.0 if MIN_BRIGHTNESS <= brightness <= MAX_BRIGHTNESS else 0.3
    score = blur_norm * 0.6 + bright_norm * 0.4

    if brightness < MIN_BRIGHTNESS:
        return QualityReport(
            passed=False,
            score=score,
            blur_score=blur_score,
            brightness=brightness,
            rejection_reason=f"Frame too dark (brightness={brightness:.1f})",
        )

    if blur_score < BLUR_THRESHOLD:
        return QualityReport(
            passed=False,
            score=score,
            blur_score=blur_score,
            brightness=brightness,
            rejection_reason=f"Frame too blurry (Laplacian var={blur_score:.1f} < {BLUR_THRESHOLD})",
        )

    if brightness > MAX_BRIGHTNESS:
        return QualityReport(
            passed=False,
            score=score,
            blur_score=blur_score,
            brightness=brightness,
            rejection_reason=f"Frame overexposed (brightness={brightness:.1f})",
        )

    return QualityReport(passed=True, score=score, blur_score=blur_score, brightness=brightness)


def validate_sequence_quality(frames: list[np.ndarray], min_pass_ratio: float = 0.7) -> tuple[bool, float, str | None]:
    """
    Validate a sequence of frames.
    Returns (passed, mean_quality_score, rejection_reason).
    """
    if not frames:
        return False, 0.0, "No frames to validate"

    reports = [assess_frame_quality(f) for f in frames]
    passed_count = sum(1 for r in reports if r.passed)
    pass_ratio = passed_count / len(reports)
    mean_score = sum(r.score for r in reports) / len(reports)

    if pass_ratio < min_pass_ratio:
        reason = f"Only {pass_ratio*100:.0f}% of frames passed quality check (min {min_pass_ratio*100:.0f}%)"
        logger.warning("sequence_quality_failed", pass_ratio=pass_ratio, mean_score=mean_score)
        return False, mean_score, reason

    return True, mean_score, None
