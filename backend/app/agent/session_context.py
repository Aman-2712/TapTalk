"""
Per-session agent context — holds in-flight results and language preferences.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from app.schemas.schemas import RecognitionResult, TranslationResult


@dataclass
class AgentSessionContext:
    session_id: str
    target_language: str = "en-IN"
    locality_state: str | None = None
    locality_consent: bool = False
    retry_count: int = 0
    max_retries: int = 3
    recognition_result: RecognitionResult | None = None
    translation_result: TranslationResult | None = None
    confirmation_pending: bool = False
    metadata: dict[str, Any] = field(default_factory=dict)
