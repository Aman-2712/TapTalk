"""
ES-01 Dynamic gesture recognizer adapter.
Uses an LSTM/Transformer trained on temporal feature sequences.
Returns MODEL_NOT_CONFIGURED when weights are absent.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from app.core.logging_config import get_logger
from app.expert_system_01.model_registry import ModelStatus, get_model_registry
from app.schemas.schemas import RecognitionCandidate, RecognitionStatus

logger = get_logger(__name__)


@dataclass
class DynamicRecognitionResult:
    status: RecognitionStatus
    candidates: list[RecognitionCandidate]
    best_match: RecognitionCandidate | None
    top_confidence: float
    model_version: str | None = None


class DynamicRecognizer:
    def recognize(self, sequence: np.ndarray) -> DynamicRecognitionResult:
        """sequence shape: (T, feature_dim)"""
        registry = get_model_registry()
        entry = registry.get("dynamic_recognizer")

        if entry.status == ModelStatus.NOT_CONFIGURED:
            logger.warning("dynamic_recognizer_not_configured")
            return DynamicRecognitionResult(
                status=RecognitionStatus.MODEL_NOT_CONFIGURED,
                candidates=[],
                best_match=None,
                top_confidence=0.0,
            )

        if entry.status == ModelStatus.LOAD_FAILED:
            return DynamicRecognitionResult(
                status=RecognitionStatus.ERROR,
                candidates=[],
                best_match=None,
                top_confidence=0.0,
                model_version=entry.version,
            )

        try:
            import torch
            checkpoint = entry.model_object
            model = _build_dynamic_model(checkpoint)
            model.eval()

            with torch.no_grad():
                tensor = torch.from_numpy(sequence).unsqueeze(0).float()  # (1, T, D)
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

            return DynamicRecognitionResult(
                status=RecognitionStatus.SUCCESS,
                candidates=candidates,
                best_match=best,
                top_confidence=float(probs[top_indices[0]]) if top_indices.size else 0.0,
                model_version=entry.version,
            )

        except Exception as exc:
            logger.error("dynamic_recognition_error", error=str(exc))
            return DynamicRecognitionResult(
                status=RecognitionStatus.ERROR,
                candidates=[],
                best_match=None,
                top_confidence=0.0,
            )


def _build_dynamic_model(checkpoint: dict):
    import torch.nn as nn

    architecture = checkpoint.get("architecture", "lstm")
    input_dim    = checkpoint.get("input_dim", 332)   # 166*2 with velocity
    hidden_dim   = checkpoint.get("hidden_dim", 256)
    num_layers   = checkpoint.get("num_layers", 2)
    num_classes  = checkpoint.get("num_classes", 100)

    if architecture == "lstm":
        class LSTMClassifier(nn.Module):
            def __init__(self):
                super().__init__()
                self.lstm = nn.LSTM(input_dim, hidden_dim, num_layers, batch_first=True, dropout=0.3)
                self.fc   = nn.Linear(hidden_dim, num_classes)

            def forward(self, x):
                _, (hn, _) = self.lstm(x)
                return self.fc(hn[-1])

        model = LSTMClassifier()
    else:
        raise ValueError(f"Unknown dynamic architecture: {architecture}")

    state_dict = checkpoint.get("state_dict", {})
    if state_dict:
        model.load_state_dict(state_dict)
    return model
