"""
Groq provider (free developer tier).
Uses groq Python SDK.
"""
from __future__ import annotations

import json
import time

from app.core.config import get_settings
from app.core.logging_config import get_logger
from app.providers.base_provider import BaseProvider, ProviderResponse, ProviderStatus
from app.providers.circuit_breaker import CircuitBreaker
from app.providers.rate_limit_handler import RateLimitState

logger = get_logger(__name__)


class GroqProvider(BaseProvider):
    name = "groq"
    is_free = True

    def __init__(self) -> None:
        self._settings = get_settings()
        self._breaker = CircuitBreaker(name="groq")
        self._rate_limiter = RateLimitState(provider="groq")
        self._client = None

    def _get_client(self):
        if self._client is None:
            from groq import AsyncGroq
            self._client = AsyncGroq(api_key=self._settings.groq_api_key)
        return self._client

    @property
    def is_configured(self) -> bool:
        return bool(self._settings.groq_api_key)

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
            logger.warning("groq_circuit_open")
            return None

        client = self._get_client()
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user",   "content": user_prompt},
        ]
        kwargs: dict = {
            "model": self._settings.groq_model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        if expect_json:
            kwargs["response_format"] = {"type": "json_object"}

        t0 = time.monotonic()
        try:
            resp = await client.chat.completions.create(**kwargs)
            latency_ms = int((time.monotonic() - t0) * 1000)

            text = resp.choices[0].message.content or ""
            usage = {
                "prompt_tokens": resp.usage.prompt_tokens if resp.usage else 0,
                "completion_tokens": resp.usage.completion_tokens if resp.usage else 0,
            }

            self._breaker.record_success()
            self._rate_limiter.reset()

            content = _parse_json_if_needed(text, expect_json)
            return ProviderResponse(
                provider="groq",
                model=self._settings.groq_model,
                content=content,
                usage=usage,
                latency_ms=latency_ms,
            )

        except Exception as exc:
            err_str = str(exc)
            if "429" in err_str or "rate" in err_str.lower():
                logger.warning("groq_rate_limited", error=err_str)
            else:
                logger.error("groq_exception", error=err_str)
            self._breaker.record_failure()
            return None


def _parse_json_if_needed(text: str, expect_json: bool):
    if not expect_json:
        return text
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.split("\n")
        cleaned = "\n".join(lines[1:-1] if lines[-1] == "```" else lines[1:])
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        return text
