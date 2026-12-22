"""
Regional language resources.
Provides state-specific vocabulary hints for translation.
Only used when locality_consent=True.
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=1)
def _regional_vocab() -> dict[str, dict[str, str]]:
    path = Path(__file__).resolve().parents[2] / "config" / "regional_resources.json"
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    return data.get("regional_vocab", {})


def get_regional_vocabulary(state: str, language_code: str) -> dict[str, str]:
    """Returns regional vocabulary hints for the given state+language combination."""
    key = f"{state}:{language_code}"
    return _regional_vocab().get(key, {})
