"""
ES-01 Frame preprocessing: resize, normalise, and convert colour space.
"""
from __future__ import annotations

try:
    import cv2  # type: ignore[import-untyped]
except ImportError:
    cv2 = None  # type: ignore[assignment]
import numpy as np

TARGET_SIZE = (224, 224)
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD  = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def preprocess_frame(frame: np.ndarray) -> np.ndarray:
    """Resize + normalise a BGR frame to float32 (H, W, C) in [0,1] range."""
    resized = cv2.resize(frame, TARGET_SIZE, interpolation=cv2.INTER_AREA)
    rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)
    normalized = (rgb.astype(np.float32) / 255.0 - MEAN) / STD
    return normalized


def preprocess_sequence(frames: list[np.ndarray]) -> np.ndarray:
    """Return (T, H, W, C) float32 array from a list of BGR frames."""
    return np.stack([preprocess_frame(f) for f in frames], axis=0)
