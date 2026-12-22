"""
Provider registry — ordered selection, health checks, fallback chain.
Enforces AI_COST_POLICY=free_only: a non-free provider is never added.
"""
from __future__ import annotations

from app.core.config import get_settings
from app.core.logging_config import get_logger
from app.providers.base_provider import BaseProvider, ProviderResponse, ProviderStatus
from app.providers.gemini_provider import GeminiProvider
from app.providers.groq_provider import GroqProvider
from app.providers.ollama_provider import OllamaProvider
from app.providers.openrouter_provider import OpenRouterProvider
from app.core.adaptive_registry import provider_registry_config

logger = get_logger(__name__)


class ProviderRegistry:
    def __init__(self) -> None:
        self._settings = get_settings()
        self._providers: dict[str, BaseProvider] = {
            "gemini":      GeminiProvider(),
            "groq":        GroqProvider(),
            "openrouter":  OpenRouterProvider(),
            "ollama":      OllamaProvider(),
        }
        self._provider_order = [item["id"] for item in provider_registry_config()]

    def _ordered_providers(self) -> list[BaseProvider]:
        order = self._provider_order
        seen: set[str] = set()
        result: list[BaseProvider] = []
        for name in order:
            if name and name not in seen:
                seen.add(name)
                p = self._providers.get(name)
                if p:
                    result.append(p)
        return result

    async def complete(
        self,
        system_prompt: str,
        user_prompt: str,
        session_id: str = "",
        expect_json: bool = False,
        temperature: float = 0.3,
        max_tokens: int = 512,
    ) -> ProviderResponse | None:
        """
        Try each provider in order. Returns the first successful response.
        Returns None if all providers are unavailable.
        Never routes to paid models.
        """
        for provider in self._ordered_providers():
            if not provider.is_free:
                logger.error(
                    "paid_provider_blocked",
                    provider=provider.name,
                    message="AI_COST_POLICY=free_only blocks this provider.",
                )
                continue

            if not provider.is_configured:
                logger.debug("provider_not_configured", provider=provider.name)
                continue

            status = await provider.health_check()
            if status in (ProviderStatus.DOWN, ProviderStatus.CIRCUIT_OPEN):
                logger.warning("provider_skipped", provider=provider.name, status=status.value)
                continue

            logger.info("provider_attempting", provider=provider.name, session_id=session_id)
            response = await provider.complete(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                expect_json=expect_json,
                temperature=temperature,
                max_tokens=max_tokens,
            )

            if response is not None:
                logger.info("provider_success", provider=provider.name, latency_ms=response.latency_ms)
                return response

            logger.warning("provider_failed_trying_next", provider=provider.name)

        logger.error("all_providers_unavailable", session_id=session_id)
        return None

    async def health_summary(self) -> dict[str, str]:
        result = {}
        for name, provider in self._providers.items():
            status = await provider.health_check()
            result[name] = status.value
        return result


_registry: ProviderRegistry | None = None


def get_provider_registry() -> ProviderRegistry:
    global _registry
    if _registry is None:
        _registry = ProviderRegistry()
    return _registry
