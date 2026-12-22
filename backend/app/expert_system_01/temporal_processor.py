"""
ES-01 Temporal feature processing.
Sliding-window segmentation and optional optical-flow delta computation
for dynamic gesture recognition.
"""
from __future__ import annotations

import numpy as np

from app.expert_system_01.feature_processor import extract_spatial_features
from app.expert_system_01.landmark_extractor import LandmarkSet


def build_sequence_features(
    landmark_sets: list[LandmarkSet],
    window_size: int = 30,
    stride: int = 15,
) -> list[np.ndarray]:
    """
    Extract spatial features per frame, then produce windowed subsequences.
    Returns a list of (window_size, feature_dim) arrays.
    """
    per_frame = [extract_spatial_features(ls) for ls in landmark_sets]

    if len(per_frame) < window_size:
        # Pad with zeros to reach window_size
        pad_needed = window_size - len(per_frame)
        pad = [np.zeros_like(per_frame[0])] * pad_needed
        per_frame = per_frame + pad
        return [np.stack(per_frame, axis=0)]

    windows = []
    for start in range(0, len(per_frame) - window_size + 1, stride):
        window = per_frame[start : start + window_size]
        windows.append(np.stack(window, axis=0))

    return windows


def compute_velocity_features(sequence: np.ndarray) -> np.ndarray:
    """
    Append per-frame velocity (first difference) to the feature sequence.
    Input: (T, D) → Output: (T, 2D)
    """
    velocity = np.diff(sequence, axis=0, prepend=sequence[:1])
    return np.concatenate([sequence, velocity], axis=-1)
