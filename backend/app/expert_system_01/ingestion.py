"""
ES-01 Frame/video ingestion.
Accepts base64-encoded JPEG frames.
Raw video is never stored — only decoded frames held in memory during processing.
"""
from __future__ import annotations

import base64
from dataclasses import dataclass

try:
    import cv2  # type: ignore[import-untyped]
except ImportError:
    cv2 = None  # type: ignore[assignment]
import numpy as np

from app.core.config import get_settings
from app.core.logging_config import get_logger

logger = get_logger(__name__)


@dataclass
class IngestedFrames:
    frames: list[np.ndarray]   # decoded BGR frames
    frame_count: int
    rejected_count: int
    rejection_reasons: list[str]


class FrameIngestionError(Exception):
    pass


def ingest_frames(frames_b64: list[str]) -> IngestedFrames:
    """
    Decode base64 JPEG frames into numpy arrays.
    Enforces min/max frame count limits.
    Rejects corrupt or undecodable frames individually.
    """
    settings = get_settings()
    if not frames_b64:
        raise FrameIngestionError("No frames provided.")

    if len(frames_b64) > settings.recognition_max_frames:
        raise FrameIngestionError(
            f"Too many frames: {len(frames_b64)} > max {settings.recognition_max_frames}"
        )

    decoded: list[np.ndarray] = []
    rejected: list[str] = []

    for i, b64_str in enumerate(frames_b64):
        try:
            raw = base64.b64decode(b64_str)
            arr = np.frombuffer(raw, dtype=np.uint8)
            frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
            if frame is None:
                rejected.append(f"frame_{i}: decode returned None")
                continue
            decoded.append(frame)
        except Exception as exc:
            rejected.append(f"frame_{i}: {exc}")

    logger.debug(
        "frames_ingested",
        total=len(frames_b64),
        decoded=len(decoded),
        rejected=len(rejected),
    )

    return IngestedFrames(
        frames=decoded,
        frame_count=len(decoded),
        rejected_count=len(rejected),
        rejection_reasons=rejected,
    )
