"""
ES-01 Static sign classifier adapter.
Wraps a PyTorch MLP/CNN trained on per-frame spatial features.
Returns MODEL_NOT_CONFIGURED if no trained weights are loaded.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from app.core.logging_config import get_logger
from app.expert_system_01.model_registry import ModelStatus, get_model_registry
from app.schemas.schemas import RecognitionCandidate, RecognitionStatus

logger = get_logger(__name__)


@dataclass
class StaticClassificationResult:
    status: RecognitionStatus
    candidates: list[RecognitionCandidate]
    best_match: RecognitionCandidate | None
    top_confidence: float
    model_version: str | None = None


class StaticClassifier:
    """
    Adapter around the static sign classification model.
    Actual inference only runs when model weights are present and loaded.
    """

    def classify(self, feature_vector: np.ndarray) -> StaticClassificationResult:
        registry = get_model_registry()
        entry = registry.get("static_classifier")

        if entry.status == ModelStatus.NOT_CONFIGURED:
            logger.warning("static_classifier_not_configured")
            return StaticClassificationResult(
                status=RecognitionStatus.MODEL_NOT_CONFIGURED,
                candidates=[],
                best_match=None,
                top_confidence=0.0,
            )

        if entry.status == ModelStatus.LOAD_FAILED:
            logger.error("static_classifier_load_failed", error=entry.error_message)
            return StaticClassificationResult(
                status=RecognitionStatus.ERROR,
                candidates=[],
                best_match=None,
                top_confidence=0.0,
                model_version=entry.version,
            )

        # Model is healthy — run inference
        try:
            import torch
            checkpoint = entry.model_object
            model = _build_model_from_checkpoint(checkpoint)
            model.eval()
            with torch.no_grad():
                tensor = torch.from_numpy(feature_vector).unsqueeze(0).float()
                logits = model(tensor)
                probs = torch.softmax(logits, dim=-1).squeeze(0).numpy()

            class_labels: list[str] = checkpoint.get("class_labels", [])
            top_k = min(5, len(probs))
            top_indices = np.argsort(probs)[::-1][:top_k]

            candidates = [
                RecognitionCandidate(
                    sign_id=class_labels[i] if i < len(class_labels) else f"class_{i}",
                    label=class_labels[i] if i < len(class_labels) else f"class_{i}",
                    confidence=float(probs[i]),
                )
                for i in top_indices
            ]
            best = candidates[0] if candidates else None

            return StaticClassificationResult(
                status=RecognitionStatus.SUCCESS,
                candidates=candidates,
                best_match=best,
                top_confidence=float(probs[top_indices[0]]) if len(top_indices) > 0 else 0.0,
                model_version=entry.version,
            )

        except Exception as exc:
            logger.error("static_classification_error", error=str(exc))
            return StaticClassificationResult(
                status=RecognitionStatus.ERROR,
                candidates=[],
                best_match=None,
                top_confidence=0.0,
                model_version=entry.version,
            )


def _build_model_from_checkpoint(checkpoint: dict):
    """
    Build the PyTorch model from the checkpoint architecture descriptor.
    Extend this function as new architectures are introduced.
    """
    import torch.nn as nn

    architecture = checkpoint.get("architecture", "mlp")
    input_dim = checkpoint.get("input_dim", 166)
    num_classes = checkpoint.get("num_classes", 100)

    if architecture == "mlp":
        model = nn.Sequential(
            nn.Linear(input_dim, 512),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(512, 256),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(256, num_classes),
        )
    else:
        raise ValueError(f"Unknown architecture: {architecture}")

    state_dict = checkpoint.get("state_dict", {})
    if state_dict:
        model.load_state_dict(state_dict)
    return model
