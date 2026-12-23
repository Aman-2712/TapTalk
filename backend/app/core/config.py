"""
Application configuration loaded from environment variables.
All secrets stay server-side — never exposed to the frontend.
"""
from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import AnyHttpUrl, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── Application ───────────────────────────────────────────
    app_env: Literal["development", "production", "test"] = "development"
    app_secret_key: str = "CHANGE-ME"
    app_api_key: str = "internal-dev-key"
    log_level: str = "INFO"

    # ── Database ──────────────────────────────────────────────
    database_url: str = "postgresql+asyncpg://taptalk:taptalk@localhost:5432/taptalk"
    database_url_sync: str = "postgresql://taptalk:taptalk@localhost:5432/taptalk"

    # ── Redis ─────────────────────────────────────────────────
    redis_url: str = "redis://localhost:6379/0"

    # ── AI Providers ──────────────────────────────────────────
    gemini_api_key: str = ""
    gemini_model: str = "gemini-1.5-flash"

    groq_api_key: str = ""
    groq_model: str = "llama3-8b-8192"

    openrouter_api_key: str = ""
    openrouter_model: str = "mistralai/mistral-7b-instruct:free"

    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5:3b"

    ai_primary_provider: str = "gemini"
    ai_secondary_provider: str = "groq"
    ai_tertiary_provider: str = "openrouter"
    ai_local_provider: str = "ollama"
    ai_cost_policy: Literal["free_only"] = "free_only"

    ai_max_retries: int = 3
    ai_request_timeout_seconds: int = 30
    ai_circuit_breaker_threshold: int = 5
    ai_circuit_breaker_reset_seconds: int = 60

    # ── Recognition ───────────────────────────────────────────
    isl_static_model_path: str = ""
    isl_dynamic_model_path: str = ""
    isl_sequence_model_path: str = ""

    recognition_confidence_threshold: float = 0.75
    recognition_min_frames: int = 10
    recognition_max_frames: int = 150

    # ── Translation ───────────────────────────────────────────
    default_target_language: str = "en-IN"
    supported_languages: str = "en-IN,te-IN,hi-IN"

    @property
    def supported_languages_list(self) -> list[str]:
        return [lang.strip() for lang in self.supported_languages.split(",")]

    # ── Safety ────────────────────────────────────────────────
    safety_min_confidence: float = 0.70
    safety_max_recovery_levels: int = 5

    # ── CORS ──────────────────────────────────────────────────
    cors_origins: str = "http://localhost:3000"

    # ── Real Caregiver Alerts (Gmail SMTP + Resend + SMS) ──
    gmail_user: str = ""
    gmail_app_password: str = ""
    resend_api_key: str = ""
    resend_from_email: str = "TapTalk Alerts <onboarding@resend.dev>"
    caregiver_alert_emails: str = ""
    fast2sms_api_key: str = ""
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_api_key_sid: str = ""
    twilio_api_key_secret: str = ""
    twilio_from_number: str = ""

    @property
    def cors_origins_list(self) -> list[str]:
        origins = [o.strip() for o in self.cors_origins.split(",") if o.strip()]
        for required in ("http://localhost:3000", "https://tap-talk-jet.vercel.app"):
            if required not in origins:
                origins.append(required)
        return origins

    @field_validator("ai_cost_policy")
    @classmethod
    def enforce_free_only(cls, v: str) -> str:
        if v != "free_only":
            raise ValueError(
                "AI_COST_POLICY must be 'free_only'. "
                "Paid routing is not permitted without explicit operator override."
            )
        return v


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
