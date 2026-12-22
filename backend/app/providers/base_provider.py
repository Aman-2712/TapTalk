"""
Abstract base class for all AI providers.
All providers must implement this interface — no provider-specific code
leaks into the agent or expert systems.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class ProviderStatus(str, Enum):
    HEALTHY = "healthy"
    DEGRADED = "degraded"
    DOWN = "down"
    CIRCUIT_OPEN = "circuit_open"
    NOT_CONFIGURED = "not_configured"


@dataclass
class ProviderResponse:
    provider: str
    model: str
    content: Any             # str or dict (for JSON mode)
    usage: dict = field(default_factory=dict)
    latency_ms: int = 0


class BaseProvider(ABC):
    name: str = "base"
    is_free: bool = True     # Safety check — only free providers allowed

    @abstractmethod
    async def complete(
        self,
        system_prompt: str,
        user_prompt: str,
        expect_json: bool = False,
        temperature: float = 0.3,
        max_tokens: int = 512,
    ) -> ProviderResponse | None:
        """
        Call the LLM. Returns None if unavailable.
        Must never raise an exception — return None instead.
        """

    @abstractmethod
    async def health_check(self) -> ProviderStatus:
        """Fast check to determine if the provider is reachable."""

    @property
    @abstractmethod
    def is_configured(self) -> bool:
        """True when the required API key / endpoint is set."""
