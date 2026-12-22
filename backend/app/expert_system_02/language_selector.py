"""
ES-02 Language selector.
User-selected language always takes precedence over detected locale.
Locality may suggest regional vocabulary preferences only with explicit consent.
"""
from __future__ import annotations

from app.core.config import get_settings
from app.core.adaptive_registry import language_registry
from app.core.logging_config import get_logger

logger = get_logger(__name__)


class UnsupportedLanguageError(Exception):
    pass


def resolve_target_language(
    user_selected_language: str | None,
    session_language: str | None,
    locality_hint: str | None,
    locality_consent: bool,
) -> str:
    """
    Returns the resolved target language code.
    Priority: user_selected > session > default.
    Locality is NEVER used to override language — only to surface vocabulary hints when consented.
    """
    settings = get_settings()
    supported = set(settings.supported_languages_list) | set(language_registry())

    for candidate in [user_selected_language, session_language, settings.default_target_language]:
        if candidate and candidate in supported:
            return candidate

    raise UnsupportedLanguageError(
        f"No supported target language found. Supported: {supported}. "
        f"User selected: {user_selected_language}"
    )


def get_locality_vocabulary_hint(
    state: str | None,
    language_code: str,
    locality_consent: bool,
) -> str | None:
    """
    Returns a locality hint string for the LLM context, only if consent was given.
    Returns None if consent is absent — locality is NOT inferred as mandatory.
    """
    if not locality_consent or not state:
        return None
    return f"User is from {state}, {language_code}. Apply regional vocabulary preferences if appropriate."
