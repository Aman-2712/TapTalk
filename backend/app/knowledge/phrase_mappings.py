"""
Deterministic phrase mappings for Level-4 fallback.
Only approved, expert-verified phrase mappings are stored here.
If a sign sequence has no mapping, the system returns None — not an invented sentence.
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=1)
def _phrase_mappings() -> list[tuple[frozenset[str], dict[str, str]]]:
    path = Path(__file__).resolve().parents[2] / "config" / "phrase_mappings.json"
    if not path.exists():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    return [
        (frozenset(item["sign_ids"]), item["phrases"])
        for item in data.get("mappings", [])
    ]


def get_deterministic_fallback(sign_ids: list[str], language_code: str) -> str | None:
    """
    Look up an approved phrase for the given sign set.
    Returns None if no expert-verified mapping exists.
    Never invents output.
    """
    sign_set = frozenset(s.upper() for s in sign_ids if s not in ("UNCERTAIN",))

    for mapping_set, phrases in _phrase_mappings():
        # Exact match or subset match
        if mapping_set == sign_set or mapping_set.issubset(sign_set):
            phrase = phrases.get(language_code) or phrases.get("en-IN")
            return phrase

    return None
