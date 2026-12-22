"""
OpenRouter provider — free-model endpoints only.
Uses httpx directly against the OpenRouter REST API.
"""
from __future__ import annotations

import json
import time

import httpx

from app.core.config import get_settings
from app.core.logging_config import get_logger
from app.providers.base_provider import BaseProvider, ProviderResponse, ProviderStatus
from app.providers.circuit_breaker import CircuitBreaker

logger = get_logger(__name__)

OPENROUTER_BASE = "https://openrouter.ai/api/v1"


class OpenRouterProvider(BaseProvider):
    name = "openrouter"
    is_free = True

    def __init__(self) -> None:
        self._settings = get_settings()
        self._breaker = CircuitBreaker(name="openrouter")

    @property
    def is_configured(self) -> bool:
        return bool(self._settings.openrouter_api_key)

    async def health_check(self) -> ProviderStatus:
        if not self.is_configured:
            return ProviderStatus.NOT_CONFIGURED
        if self._breaker.is_open:
            return ProviderStatus.CIRCUIT_OPEN
        return ProviderStatus.HEALTHY

    async def complete(
        self,
        system_prompt: str,
        user_prompt: str,
        expect_json: bool = False,
        temperature: float = 0.3,
        max_tokens: int = 512,
    ) -> ProviderResponse | None:
        if not self.is_configured:
            return None
        if self._breaker.is_open:
            return None

        model = self._settings.openrouter_model
        # Enforce free-model selection
        if ":free" not in model:
            logger.warning("openrouter_non_free_model_blocked", model=model)
            return None

        headers = {
            "Authorization": f"Bearer {self._settings.openrouter_api_key}",
            "HTTP-Referer": "https://taptalk.app",
            "X-Title": "TapTalk",
        }
        payload = {
            "model": model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user",   "content": user_prompt},
            ],
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        t0 = time.monotonic()
        try:
            async with httpx.AsyncClient(timeout=self._settings.ai_request_timeout_seconds) as client:
                resp = await client.post(
                    f"{OPENROUTER_BASE}/chat/completions",
                    json=payload,
                    headers=headers,
                )
            latency_ms = int((time.monotonic() - t0) * 1000)

            if resp.status_code == 429:
                self._breaker.record_failure()
                return None
            if resp.status_code != 200:
                self._breaker.record_failure()
                logger.error("openrouter_error", status=resp.status_code)
                return None

            data = resp.json()
            text = data["choices"][0]["message"]["content"]
            usage = data.get("usage", {})

            self._breaker.record_success()
            content = _parse_json_if_needed(text, expect_json)
            return ProviderResponse(provider="openrouter", model=model, content=content, usage=usage, latency_ms=latency_ms)

        except Exception as exc:
            self._breaker.record_failure()
            logger.error("openrouter_exception", error=str(exc))
            return None


def _parse_json_if_needed(text: str, expect_json: bool):
    if not expect_json:
        return text
    cleaned = text.strip().lstrip("```json").lstrip("```").rstrip("```").strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        return text
