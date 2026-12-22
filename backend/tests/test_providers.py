"""
Tests for AI provider architecture.
Mock providers are used exclusively — clearly labelled as test fixtures.
Never claims to test real-world LLM accuracy.
"""
from __future__ import annotations

import pytest

from app.providers.base_provider import ProviderStatus


def test_circuit_breaker_opens_after_threshold():
    from app.providers.circuit_breaker import CircuitBreaker
    cb = CircuitBreaker(name="test", threshold=3, reset_seconds=60)
    for _ in range(3):
        cb.record_failure()
    assert cb.is_open


def test_circuit_breaker_closes_after_reset(monkeypatch):
    from app.providers.circuit_breaker import CircuitBreaker
    cb = CircuitBreaker(name="test", threshold=1, reset_seconds=1)
    cb.record_failure()
    assert cb.is_open
    cb._last_failure_time -= 2.0
    assert not cb.is_open


def test_circuit_breaker_resets_on_success():
    from app.providers.circuit_breaker import CircuitBreaker
    cb = CircuitBreaker(name="test", threshold=5, reset_seconds=60)
    for _ in range(3):
        cb.record_failure()
    cb.record_success()
    assert not cb.is_open
    assert cb._failure_count == 0


@pytest.mark.asyncio
async def test_gemini_not_configured_returns_none():
    """With no API key, Gemini must return None — not raise."""
    import os
    os.environ["GEMINI_API_KEY"] = ""
    # Reset settings cache
    from app.core.config import get_settings
    get_settings.cache_clear()

    from app.providers.gemini_provider import GeminiProvider
    provider = GeminiProvider()
    assert not provider.is_configured
    result = await provider.complete("system", "user")
    assert result is None


@pytest.mark.asyncio
async def test_provider_registry_all_unavailable():
    """Registry must return None when all providers are unconfigured — not raise."""
    import os
    for key in ["GEMINI_API_KEY", "GROQ_API_KEY", "OPENROUTER_API_KEY"]:
        os.environ[key] = ""
    os.environ["OLLAMA_BASE_URL"] = "http://localhost:19999"  # non-existent port
    from app.core.config import get_settings
    get_settings.cache_clear()

    from app.providers.provider_registry import ProviderRegistry
    registry = ProviderRegistry()
    result = await registry.complete("system", "user", session_id="test")
    assert result is None


def test_free_policy_enforced():
    """AI_COST_POLICY must reject non-free_only values at config load time."""
    import os
    os.environ["AI_COST_POLICY"] = "paid"
    from app.core.config import Settings
    with pytest.raises(Exception):
        Settings()
    os.environ["AI_COST_POLICY"] = "free_only"
    from app.core.config import get_settings
    get_settings.cache_clear()
