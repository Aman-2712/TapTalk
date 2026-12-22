"""
ES-01 Model Registry — load, version, and health-check trained sign recognition models.

If no weights are configured the registry returns MODEL_NOT_CONFIGURED explicitly.
It never returns fabricated predictions.
"""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path

from app.core.config import get_settings
from app.core.logging_config import get_logger

logger = get_logger(__name__)


class ModelStatus(str, Enum):
    CONFIGURED = "CONFIGURED"
    NOT_CONFIGURED = "NOT_CONFIGURED"
    LOAD_FAILED = "LOAD_FAILED"
    HEALTHY = "HEALTHY"


@dataclass
class ModelEntry:
    model_type: str          # static_classifier | dynamic_recognizer | sequence_recognizer
    version: str
    weights_path: str | None
    status: ModelStatus
    model_object: object | None = None   # actual loaded PyTorch model
    error_message: str | None = None
    metadata: dict = field(default_factory=dict)

    @property
    def is_ready(self) -> bool:
        return self.status == ModelStatus.HEALTHY


class SignModelRegistry:
    """
    Central registry for ISL recognition models.

    Usage:
        registry = SignModelRegistry()
        registry.load_all()
        entry = registry.get("static_classifier")
        if not entry.is_ready:
            # return MODEL_NOT_CONFIGURED to caller
    """

    def __init__(self) -> None:
        self._entries: dict[str, ModelEntry] = {}
        self._settings = get_settings()

    def load_all(self) -> None:
        """Attempt to load all configured model weights. Reports status honestly."""
        self._load_model(
            model_type="static_classifier",
            weights_path=self._settings.isl_static_model_path or None,
        )
        self._load_model(
            model_type="dynamic_recognizer",
            weights_path=self._settings.isl_dynamic_model_path or None,
        )
        self._load_model(
            model_type="sequence_recognizer",
            weights_path=self._settings.isl_sequence_model_path or None,
        )

    def _load_model(self, model_type: str, weights_path: str | None) -> None:
        if not weights_path:
            logger.warning(
                "model_not_configured",
                model_type=model_type,
                message="No weights path configured. Recognition unavailable.",
            )
            self._entries[model_type] = ModelEntry(
                model_type=model_type,
                version="unset",
                weights_path=None,
                status=ModelStatus.NOT_CONFIGURED,
            )
            return

        path = Path(weights_path)
        if not path.exists():
            logger.error(
                "model_weights_not_found",
                model_type=model_type,
                path=weights_path,
            )
            self._entries[model_type] = ModelEntry(
                model_type=model_type,
                version="unknown",
                weights_path=weights_path,
                status=ModelStatus.LOAD_FAILED,
                error_message=f"Weights file not found: {weights_path}",
            )
            return

        try:
            import torch
            checkpoint = torch.load(weights_path, map_location="cpu")
            version = checkpoint.get("version", "unknown")
            # Model object construction depends on the checkpoint architecture key.
            # Actual model class is resolved by the specific adapter (static_classifier.py etc.)
            # Here we store the raw checkpoint until the adapter requests it.
            self._entries[model_type] = ModelEntry(
                model_type=model_type,
                version=version,
                weights_path=weights_path,
                status=ModelStatus.HEALTHY,
                model_object=checkpoint,
                metadata={"architecture": checkpoint.get("architecture", "unknown")},
            )
            logger.info("model_loaded", model_type=model_type, version=version)
        except Exception as exc:
            logger.error("model_load_failed", model_type=model_type, error=str(exc))
            self._entries[model_type] = ModelEntry(
                model_type=model_type,
                version="unknown",
                weights_path=weights_path,
                status=ModelStatus.LOAD_FAILED,
                error_message=str(exc),
            )

    def get(self, model_type: str) -> ModelEntry:
        return self._entries.get(
            model_type,
            ModelEntry(
                model_type=model_type,
                version="unset",
                weights_path=None,
                status=ModelStatus.NOT_CONFIGURED,
            ),
        )

    def health_summary(self) -> dict[str, str]:
        return {k: v.status.value for k, v in self._entries.items()}


# Module-level singleton — initialised in app startup
_registry: SignModelRegistry | None = None


def get_model_registry() -> SignModelRegistry:
    global _registry
    if _registry is None:
        _registry = SignModelRegistry()
        _registry.load_all()
    return _registry
