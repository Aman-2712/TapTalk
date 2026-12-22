"""
Bounded retry policy for agent steps.
"""
from __future__ import annotations

from app.core.config import get_settings


class RetryPolicy:
    def __init__(self, max_retries: int | None = None) -> None:
        self._max = max_retries or get_settings().ai_max_retries
        self._count = 0

    @property
    def exhausted(self) -> bool:
        return self._count >= self._max

    def increment(self) -> None:
        self._count += 1

    @property
    def count(self) -> int:
        return self._count
