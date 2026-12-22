"""
Model performance metrics — recognition accuracy, latency, fallback frequency.
Metrics are exposed via /api/v1/health endpoints.
"""
from __future__ import annotations

import threading
from collections import defaultdict
from dataclasses import dataclass, field


@dataclass
class MetricsBucket:
    recognition_attempts: int = 0
    recognition_successes: int = 0
    recognition_model_not_configured: int = 0
    translation_attempts: int = 0
    translation_successes: int = 0
    fallback_activations: int = 0
    safety_rejections: int = 0
    provider_calls: dict[str, int] = field(default_factory=lambda: defaultdict(int))
    total_latency_ms: int = 0
    latency_samples: int = 0

    @property
    def recognition_accuracy(self) -> float:
        if self.recognition_attempts == 0:
            return 0.0
        return self.recognition_successes / self.recognition_attempts

    @property
    def average_latency_ms(self) -> float:
        if self.latency_samples == 0:
            return 0.0
        return self.total_latency_ms / self.latency_samples


_metrics = MetricsBucket()
_lock = threading.Lock()


def record_recognition_attempt(success: bool, model_not_configured: bool = False) -> None:
    with _lock:
        _metrics.recognition_attempts += 1
        if success:
            _metrics.recognition_successes += 1
        if model_not_configured:
            _metrics.recognition_model_not_configured += 1


def record_translation_attempt(success: bool) -> None:
    with _lock:
        _metrics.translation_attempts += 1
        if success:
            _metrics.translation_successes += 1


def record_fallback(provider: str) -> None:
    with _lock:
        _metrics.fallback_activations += 1
        _metrics.provider_calls[provider] += 1


def record_safety_rejection() -> None:
    with _lock:
        _metrics.safety_rejections += 1


def record_latency(ms: int) -> None:
    with _lock:
        _metrics.total_latency_ms += ms
        _metrics.latency_samples += 1


def get_metrics_snapshot() -> dict:
    with _lock:
        return {
            "recognition_attempts": _metrics.recognition_attempts,
            "recognition_successes": _metrics.recognition_successes,
            "recognition_accuracy": _metrics.recognition_accuracy,
            "recognition_model_not_configured": _metrics.recognition_model_not_configured,
            "translation_attempts": _metrics.translation_attempts,
            "translation_successes": _metrics.translation_successes,
            "fallback_activations": _metrics.fallback_activations,
            "safety_rejections": _metrics.safety_rejections,
            "provider_calls": dict(_metrics.provider_calls),
            "average_latency_ms": _metrics.average_latency_ms,
        }
