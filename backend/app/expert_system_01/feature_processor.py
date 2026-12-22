"""
ES-01 Spatial feature processing.
Converts raw MediaPipe landmarks into normalised feature vectors suitable for
static sign classification (joint angles, inter-joint distances, relative positions).
"""
from __future__ import annotations

import math

import numpy as np

from app.expert_system_01.landmark_extractor import LandmarkSet

# MediaPipe hand landmark indices for key joints
FINGER_TIPS  = [4, 8, 12, 16, 20]
FINGER_MCPS  = [1, 5, 9, 13, 17]
WRIST        = 0


def _lm_to_array(landmarks: list[dict] | None, fill_len: int = 21) -> np.ndarray:
    """Convert landmark list to (N, 3) float32 array. Zeros if absent."""
    if landmarks is None:
        return np.zeros((fill_len, 3), dtype=np.float32)
    arr = np.array([[lm["x"], lm["y"], lm["z"]] for lm in landmarks], dtype=np.float32)
    return arr


def _normalise_hand(hand_arr: np.ndarray) -> np.ndarray:
    """
    Translate so wrist is origin, then scale by palm diagonal.
    Makes features invariant to hand position and size.
    """
    wrist = hand_arr[WRIST]
    shifted = hand_arr - wrist
    # Scale: distance from wrist to middle finger MCP (index 9)
    scale = np.linalg.norm(shifted[9]) + 1e-6
    return shifted / scale


def _joint_angles(hand_arr: np.ndarray) -> np.ndarray:
    """Compute bend angles at each proximal joint (5 fingers × 2 joints = 10 angles)."""
    angles = []
    # finger definitions: (tip, pip, mcp) indices
    finger_joints = [
        (4, 3, 2),   # thumb
        (8, 7, 6),   # index
        (12, 11, 10),
        (16, 15, 14),
        (20, 19, 18),
    ]
    for tip, pip, mcp in finger_joints:
        v1 = hand_arr[tip] - hand_arr[pip]
        v2 = hand_arr[mcp] - hand_arr[pip]
        cos_a = np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2) + 1e-6)
        angles.append(math.acos(float(np.clip(cos_a, -1.0, 1.0))))
        # second joint angle
        v3 = hand_arr[pip] - hand_arr[mcp]
        v4 = hand_arr[mcp - 1] - hand_arr[mcp]
        cos_b = np.dot(v3, v4) / (np.linalg.norm(v3) * np.linalg.norm(v4) + 1e-6)
        angles.append(math.acos(float(np.clip(cos_b, -1.0, 1.0))))
    return np.array(angles, dtype=np.float32)


def extract_spatial_features(landmark_set: LandmarkSet) -> np.ndarray:
    """
    Returns a 1-D feature vector combining both hands' normalised coords + angles.
    Shape: (21*3 + 10) * 2 = 83*2 = 166 dims
    """
    left_arr  = _normalise_hand(_lm_to_array(landmark_set.left_hand))
    right_arr = _normalise_hand(_lm_to_array(landmark_set.right_hand))

    left_angles  = _joint_angles(left_arr)
    right_angles = _joint_angles(right_arr)

    return np.concatenate([
        left_arr.flatten(),
        left_angles,
        right_arr.flatten(),
        right_angles,
    ])
