"""Configuration-backed adaptive registries.

This module intentionally keeps configuration in one JSON document. Database
managed resources can extend these lists through the migration-backed tables.
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any


@lru_cache(maxsize=1)
def adaptive_config() -> dict[str, Any]:
    path = Path(__file__).resolve().parents[2] / "config" / "adaptive.json"
    if not path.exists():
        return {
            "languages": [],
            "sign_languages": [],
            "providers": [],
            "recovery": {},
            "confidence": {},
        }
    return json.loads(path.read_text(encoding="utf-8"))


def language_registry() -> dict[str, dict[str, Any]]:
    return {
        item["id"]: item
        for item in adaptive_config().get("languages", [])
        if item.get("enabled", True)
    }


def sign_language_registry() -> dict[str, dict[str, Any]]:
    return {
        item["id"]: item
        for item in adaptive_config().get("sign_languages", [])
        if item.get("enabled", True)
    }


def provider_registry_config() -> list[dict[str, Any]]:
    return sorted(
        (
            item for item in adaptive_config().get("providers", [])
            if item.get("enabled", True)
        ),
        key=lambda item: item.get("priority", 999),
    )


def recovery_strategy_enabled(name: str) -> bool:
    return bool(adaptive_config().get("recovery", {}).get(name, {}).get("enabled", False))
