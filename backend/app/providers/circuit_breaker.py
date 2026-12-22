"""
Circuit breaker per provider.
Opens after threshold consecutive failures, resets after reset_seconds.
"""
from __future__ import annotations

import time
from dataclasses import dataclass, field

from app.core.config import get_settings


@dataclass
class CircuitBreaker:
    name: str
    threshold: int = 5
    reset_seconds: int = 60
    _failure_count: int = field(default=0, init=False)
    _last_failure_time: float = field(default=0.0, init=False)
    _open: bool = field(default=False, init=False)

    def __post_init__(self):
        settings = get_settings()
        if self.threshold == 5:
            self.threshold = settings.ai_circuit_breaker_threshold
        if self.reset_seconds == 60:
            self.reset_seconds = settings.ai_circuit_breaker_reset_seconds

    @property
    def is_open(self) -> bool:
        if self._open:
            if time.monotonic() - self._last_failure_time > self.reset_seconds:
                self._open = False
                self._failure_count = 0
        return self._open

    def record_success(self) -> None:
        self._failure_count = 0
        self._open = False

    def record_failure(self) -> None:
        self._failure_count += 1
        self._last_failure_time = time.monotonic()
        if self._failure_count >= self.threshold:
            self._open = True

    def status_dict(self) -> dict:
        return {
            "open": self.is_open,
            "failure_count": self._failure_count,
            "threshold": self.threshold,
        }
