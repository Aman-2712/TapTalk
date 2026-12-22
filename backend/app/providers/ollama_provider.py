"""
Ollama local inference provider.
Used when cloud providers are unavailable or quota-exhausted.
Discovers available models at startup, checks structured JSON output capability.
"""
from __future__ import annotations

import json
import time
from typing import Any

import httpx

from app.core.config import get_settings
from app.core.logging_config import get_logger
from app.providers.base_provider import BaseProvider, ProviderResponse, ProviderStatus
from app.providers.circuit_breaker import CircuitBreaker

logger = get_logger(__name__)


class OllamaProvider(BaseProvider):
    name = "ollama"
    is_free = True

    def __init__(self) -> None:
        self._settings = get_settings()
        self._breaker = CircuitBreaker(name="ollama")
        self._available_models: list[str] = []
        self._supports_json_format: bool | None = None

    @property
    def is_configured(self) -> bool:
        return bool(self._settings.ollama_base_url and self._settings.ollama_model)

    @property
    def base_url(self) -> str:
        return self._settings.ollama_base_url.rstrip("/")

    async def discover_models(self) -> list[str]:
        """List models available in the local Ollama instance."""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(f"{self.base_url}/api/tags")
            if resp.status_code == 200:
                data = resp.json()
                self._available_models = [m["name"] for m in data.get("models", [])]
                logger.info("ollama_models_discovered", models=self._available_models)
                return self._available_models
        except Exception as exc:
            logger.warning("ollama_discovery_failed", error=str(exc))
        return []

    async def health_check(self) -> ProviderStatus:
        if not self.is_configured:
            return ProviderStatus.NOT_CONFIGURED
        if self._breaker.is_open:
            return ProviderStatus.CIRCUIT_OPEN
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                resp = await client.get(f"{self.base_url}/api/tags")
            if resp.status_code == 200:
                return ProviderStatus.HEALTHY
            return ProviderStatus.DEGRADED
        except Exception:
            return ProviderStatus.DOWN

    async def _check_json_support(self) -> bool:
        """Probe whether the configured model supports JSON format mode."""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(
                    f"{self.base_url}/api/generate",
                    json={
                        "model": self._settings.ollama_model,
                        "prompt": 'Reply with {"ok": true}',
                        "format": "json",
                        "stream": False,
                        "options": {"num_predict": 20},
                    },
                )
            if resp.status_code == 200:
                data = resp.json()
                raw = data.get("response", "")
                json.loads(raw)  # Succeeds → model supports JSON format
                return True
        except Exception:
            pass
        return False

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
            logger.warning("ollama_circuit_open")
            return None

        # Lazy JSON capability check
        if expect_json and self._supports_json_format is None:
            self._supports_json_format = await self._check_json_support()

        model = self._settings.ollama_model
        combined = f"<system>\n{system_prompt}\n</system>\n\n{user_prompt}"

        payload: dict[str, Any] = {
            "model": model,
            "prompt": combined,
            "stream": False,
            "options": {
                "temperature": temperature,
                "num_predict": max_tokens,
            },
        }
        if expect_json and self._supports_json_format:
            payload["format"] = "json"

        t0 = time.monotonic()
        try:
            async with httpx.AsyncClient(
                timeout=self._settings.ai_request_timeout_seconds
            ) as client:
                resp = await client.post(f"{self.base_url}/api/generate", json=payload)

            latency_ms = int((time.monotonic() - t0) * 1000)

            if resp.status_code != 200:
                self._breaker.record_failure()
                logger.error("ollama_error", status=resp.status_code, model=model)
                return None

            data = resp.json()
            text = data.get("response", "")
            self._breaker.record_success()

            content: Any = text
            if expect_json:
                try:
                    content = json.loads(text.strip())
                except json.JSONDecodeError:
                    content = text

            return ProviderResponse(
                provider="ollama",
                model=model,
                content=content,
                usage={"eval_count": data.get("eval_count", 0)},
                latency_ms=latency_ms,
            )

        except Exception as exc:
            self._breaker.record_failure()
            logger.error("ollama_exception", error=str(exc))
            return None
