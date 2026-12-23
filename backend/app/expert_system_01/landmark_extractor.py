"""
ES-01 MediaPipe landmark extraction.
Extracts hand landmarks (21 points × 2 hands) and body pose (33 points).
Facial landmarks for non-manual features (eyebrows, mouth) where available.
"""
from __future__ import annotations

from dataclasses import dataclass, field

try:
    import cv2  # type: ignore[import-untyped]
except ImportError:
    cv2 = None  # type: ignore[assignment]
import numpy as np

from app.core.logging_config import get_logger

logger = get_logger(__name__)

try:
    import mediapipe as mp
    _mp_hands = mp.solutions.hands
    _mp_pose  = mp.solutions.pose
    _mp_face  = mp.solutions.face_mesh
    MEDIAPIPE_AVAILABLE = cv2 is not None
except (ImportError, AttributeError):
    MEDIAPIPE_AVAILABLE = False
    logger.warning("mediapipe_unavailable", message="MediaPipe unavailable — server landmark extraction disabled (browser WASM active).")


@dataclass
class LandmarkSet:
    left_hand: list[dict] | None      # list of {x, y, z} dicts, len=21
    right_hand: list[dict] | None
    pose: list[dict] | None           # len=33
    face: list[dict] | None           # len=468 (face mesh keypoints)
    hands_detected: int = 0


class LandmarkExtractorError(Exception):
    pass


class LandmarkExtractor:
    def __init__(self) -> None:
        if not MEDIAPIPE_AVAILABLE:
            raise LandmarkExtractorError("MediaPipe is not installed.")
        self._hands = _mp_hands.Hands(
            static_image_mode=False,
            max_num_hands=2,
            min_detection_confidence=0.6,
            min_tracking_confidence=0.5,
        )
        self._pose = _mp_pose.Pose(
            static_image_mode=False,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        )
        self._face = _mp_face.FaceMesh(
            static_image_mode=False,
            max_num_faces=1,
            refine_landmarks=False,
            min_detection_confidence=0.5,
        )

    def extract_frame(self, frame_bgr: np.ndarray) -> LandmarkSet:
        rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        rgb.flags.writeable = False

        hand_results = self._hands.process(rgb)
        pose_results = self._pose.process(rgb)
        face_results = self._face.process(rgb)

        rgb.flags.writeable = True

        left_hand = None
        right_hand = None
        hands_detected = 0

        if hand_results.multi_hand_landmarks and hand_results.multi_handedness:
            for lm, handedness in zip(
                hand_results.multi_hand_landmarks,
                hand_results.multi_handedness,
            ):
                label = handedness.classification[0].label  # "Left" or "Right"
                coords = [{"x": p.x, "y": p.y, "z": p.z} for p in lm.landmark]
                if label == "Left":
                    left_hand = coords
                else:
                    right_hand = coords
                hands_detected += 1

        pose = None
        if pose_results.pose_landmarks:
            pose = [{"x": p.x, "y": p.y, "z": p.z, "visibility": p.visibility}
                    for p in pose_results.pose_landmarks.landmark]

        face = None
        if face_results.multi_face_landmarks:
            face = [{"x": p.x, "y": p.y, "z": p.z}
                    for p in face_results.multi_face_landmarks[0].landmark]

        return LandmarkSet(
            left_hand=left_hand,
            right_hand=right_hand,
            pose=pose,
            face=face,
            hands_detected=hands_detected,
        )

    def extract_sequence(self, frames: list[np.ndarray]) -> list[LandmarkSet]:
        return [self.extract_frame(f) for f in frames]

    def close(self) -> None:
        self._hands.close()
        self._pose.close()
        self._face.close()
