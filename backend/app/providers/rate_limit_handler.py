"""
HTTP 429 and rate-limit handling with exponential backoff.
Prevents unbounded retries and quota exhaustion.
"""
from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass, field

from app.core.logging_config import get_logger

logger = get_logger(__name__)

DEFAULT_BASE_DELAY = 1.0    # seconds
DEFAULT_MAX_DELAY  = 32.0
DEFAULT_MAX_RETRIES = 3


@dataclass
class RateLimitState:
    provider: str
    base_delay: float = DEFAULT_BASE_DELAY
    max_delay: float = DEFAULT_MAX_DELAY
    max_retries: int = DEFAULT_MAX_RETRIES
    _retry_count: int = field(default=0, init=False)
    _last_retry_time: float = field(default=0.0, init=False)

    @property
    def should_retry(self) -> bool:
        return self._retry_count < self.max_retries

    async def wait_and_retry(self) -> None:
        delay = min(self.base_delay * (2 ** self._retry_count), self.max_delay)
        self._retry_count += 1
        self._last_retry_time = time.monotonic()
        logger.warning(
            "rate_limit_backoff",
            provider=self.provider,
            delay=delay,
            attempt=self._retry_count,
        )
        await asyncio.sleep(delay)

    def reset(self) -> None:
        self._retry_count = 0

    def exhausted_message(self) -> str:
        return (
            f"Provider {self.provider} rate-limit retries exhausted "
            f"after {self._retry_count} attempts."
        )
