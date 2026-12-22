"""
Google Gemini provider (free Developer API via AI Studio).
Uses google-generativeai SDK.
"""
from __future__ import annotations

import asyncio
import json
import time

import httpx

from app.core.config import get_settings
from app.core.logging_config import get_logger
from app.providers.base_provider import BaseProvider, ProviderResponse, ProviderStatus
from app.providers.circuit_breaker import CircuitBreaker
from app.providers.rate_limit_handler import RateLimitState

logger = get_logger(__name__)


class GeminiProvider(BaseProvider):
    name = "gemini"
    is_free = True

    def __init__(self) -> None:
        self._settings = get_settings()
        self._breaker = CircuitBreaker(name="gemini")
        self._rate_limiter = RateLimitState(provider="gemini")

    @property
    def is_configured(self) -> bool:
        return bool(self._settings.gemini_api_key)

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
            logger.warning("gemini_circuit_open")
            return None

        api_key = self._settings.gemini_api_key
        model   = self._settings.gemini_model
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"

        combined_prompt = f"{system_prompt}\n\n{user_prompt}"
        if expect_json:
            combined_prompt += "\n\nRespond with valid JSON only."

        payload = {
            "contents": [{"parts": [{"text": combined_prompt}]}],
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": max_tokens,
            },
        }

        t0 = time.monotonic()
        try:
            async with httpx.AsyncClient(timeout=self._settings.ai_request_timeout_seconds) as client:
                resp = await client.post(url, json=payload)

            latency_ms = int((time.monotonic() - t0) * 1000)

            if resp.status_code == 429:
                self._breaker.record_failure()
                logger.warning("gemini_rate_limited", status=429)
                return None

            if resp.status_code != 200:
                self._breaker.record_failure()
                logger.error("gemini_error", status=resp.status_code, body=resp.text[:200])
                return None

            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            usage = data.get("usageMetadata", {})

            self._breaker.record_success()
            self._rate_limiter.reset()

            content = _parse_json_if_needed(text, expect_json)
            return ProviderResponse(
                provider="gemini",
                model=model,
                content=content,
                usage=usage,
                latency_ms=latency_ms,
            )

        except Exception as exc:
            self._breaker.record_failure()
            logger.error("gemini_exception", error=str(exc))
            return None


def _parse_json_if_needed(text: str, expect_json: bool):
    if not expect_json:
        return text
    # Strip markdown code fences if present
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.split("\n")
        cleaned = "\n".join(lines[1:-1] if lines[-1] == "```" else lines[1:])
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        return text
