"""
Translation dictionaries for common terms across supported languages.
Used as supplementary reference in grammar validation.
"""
from __future__ import annotations

from app.core.adaptive_registry import language_registry

LANGUAGE_NAMES = {
    language_id: definition["display_name"]
    for language_id, definition in language_registry().items()
}

SUPPORTED_LANGUAGES = list(LANGUAGE_NAMES)
